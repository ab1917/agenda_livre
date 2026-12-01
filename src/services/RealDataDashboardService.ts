import { supabase } from '@/integrations/supabase/client';
import { differenceInDays, parseISO, format, startOfMonth, endOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';

/**
 * Interface para dados reais do dashboard
 */
export interface RealDashboardData {
  // Métricas do ciclo atual
  cycleMetrics: {
    appointments: {
      real: number;
      total: number;
      limit: number;
      percentage: number;
    };
    whatsapp: {
      real: number;
      total: number;
      limit: number;
      percentage: number;
    };
    clients: {
      real: number;
      total: number;
      limit: number;
    };
    services: {
      real: number;
      total: number;
      limit: number;
    };
  };
  
  // Informações do ciclo
  cycleInfo: {
    startDate: string;
    endDate: string;
    daysUsed: number;
    totalDays: number;
    daysRemaining: number;
    progressPercentage: number;
  };
  
  // Estatísticas mensais
  monthlyStats: {
    revenue: number;
    realAppointments: number;
    realClients: number;
    conversionRate: number;
  };
  
  // Dados para gráficos (12 meses)
  chartData: {
    monthlyRevenue: number[];
    monthlyRealAppointments: number[];
    monthlyTotalAppointments: number[];
  };
  
  // Próximos agendamentos reais
  upcomingRealAppointments: any[];
  
  // Atividades recentes reais
  recentRealActivities: any[];
  
  // Qualidade dos dados
  dataQuality: {
    totalAppointments: number;
    realAppointments: number;
    testDataFiltered: number;
    realDataPercentage: number;
    lastUpdated: string;
  };
}

/**
 * Função para verificar se um agendamento é real
 */
function isRealAppointment(appointment: any): boolean {
  // Critérios para identificar agendamentos reais
  const isTestName = appointment.client_name && (
    appointment.client_name.toLowerCase().includes('teste') ||
    appointment.client_name.toLowerCase().includes('test') ||
    appointment.client_name.toLowerCase().includes('cliente') ||
    appointment.client_name.match(/^cliente \d+/i) ||
    appointment.client_name === 'Jose das Coves' // Nome comum em testes
  );

  const isValidPhone = appointment.client_phone && 
    appointment.client_phone.length >= 10 && 
    !appointment.client_phone.includes('123456789') &&
    !appointment.client_phone.includes('000000000');

  const appointmentDate = new Date(appointment.appointment_date);
  const now = new Date();
  const oneYearAgo = new Date();
  oneYearAgo.setFullYear(now.getFullYear() - 1);
  const oneYearFromNow = new Date();
  oneYearFromNow.setFullYear(now.getFullYear() + 1);

  const isReasonableDate = appointmentDate >= oneYearAgo && appointmentDate <= oneYearFromNow;

  // Considerar real se:
  // - Não é nome de teste
  // - Tem telefone válido
  // - Data é razoável
  return !isTestName && isValidPhone && isReasonableDate;
}

/**
 * Função para verificar se uma mensagem WhatsApp é real
 */
function isRealWhatsAppMessage(log: any): boolean {
  // Verificar se é um evento WhatsApp
  const isWhatsAppEvent = log.event_type?.includes('CONFIRMATION_SENT') ||
    log.event_type?.includes('REMINDER_SENT') ||
    log.event_type?.includes('confirmation') ||
    log.event_type?.includes('whatsapp');

  if (!isWhatsAppEvent) return false;

  // Verificar se foi enviado com sucesso
  if (log.status !== 'success') return false;

  // Verificar dados do evento
  let eventData = {};
  try {
    eventData = typeof log.event_data === 'string' ? JSON.parse(log.event_data) : log.event_data || {};
  } catch (e) {
    return false;
  }

  // Verificar se tem dados de cliente válidos
  const clientName = eventData.client_name;
  const clientPhone = eventData.phone;

  if (!clientName || !clientPhone) return false;

  // Aplicar mesmos critérios dos agendamentos
  const isTestName = clientName.toLowerCase().includes('teste') ||
    clientName.toLowerCase().includes('test') ||
    clientName.toLowerCase().includes('cliente') ||
    clientName.match(/^cliente \d+/i) ||
    clientName === 'Jose das Coves';

  const isValidPhone = clientPhone.length >= 10 && 
    !clientPhone.includes('123456789') &&
    !clientPhone.includes('000000000');

  return !isTestName && isValidPhone;
}

/**
 * Serviço para buscar dados reais do dashboard
 */
export class RealDataDashboardService {
  private static cache: Map<string, { data: RealDashboardData; timestamp: number }> = new Map();
  private static CACHE_TTL = 5 * 60 * 1000; // 5 minutos

  /**
   * Busca dados reais do dashboard para um usuário
   */
  static async getRealDashboardData(userId: string): Promise<RealDashboardData> {
    // Verificar cache
    const cached = this.cache.get(userId);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      console.log('📊 Usando dados reais do cache');
      return cached.data;
    }

    console.log('📊 Buscando dados reais do dashboard...');

    try {
      // 1. Buscar dados do profissional
      const { data: professional, error: profError } = await supabase
        .from('professionals')
        .select('id')
        .eq('user_id', userId)
        .single();

      if (profError || !professional) {
        throw new Error('Profissional não encontrado');
      }

      const professionalId = professional.id;

      // 2. Buscar plan_limits para obter informações do ciclo
      const { data: planLimits, error: planError } = await supabase
        .from('plan_limits')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (planError || !planLimits) {
        throw new Error('Limites do plano não encontrados');
      }

      // 3. Buscar todos os agendamentos do ano atual
      const currentYear = new Date().getFullYear();
      const yearStart = `${currentYear}-01-01`;
      const yearEnd = `${currentYear}-12-31`;

      const { data: allAppointments, error: appointmentsError } = await supabase
        .from('appointments')
        .select('*')
        .eq('professional_id', professionalId)
        .gte('appointment_date', yearStart)
        .lte('appointment_date', yearEnd)
        .order('appointment_date', { ascending: false });

      if (appointmentsError) {
        throw new Error('Erro ao buscar agendamentos');
      }

      // 4. Filtrar agendamentos reais
      const realAppointments = (allAppointments || []).filter(isRealAppointment);

      // 5. Buscar logs de automação (WhatsApp)
      const { data: automationLogs, error: logsError } = await supabase
        .from('automation_logs')
        .select('*')
        .eq('professional_id', professionalId)
        .gte('created_at', planLimits.current_period_start)
        .lt('created_at', planLimits.current_period_end)
        .order('created_at', { ascending: false });

      if (logsError) {
        throw new Error('Erro ao buscar logs de automação');
      }

      // 6. Filtrar mensagens WhatsApp reais
      const realWhatsAppMessages = (automationLogs || []).filter(isRealWhatsAppMessage);

      // 7. Buscar clientes e serviços
      const { data: clients, error: clientsError } = await supabase
        .from('clients')
        .select('*')
        .eq('user_id', userId);

      const { data: services, error: servicesError } = await supabase
        .from('services')
        .select('*')
        .eq('professional_id', professionalId);

      // 8. Calcular métricas do ciclo
      const cycleStart = parseISO(planLimits.current_period_start);
      const cycleEnd = parseISO(planLimits.current_period_end);
      const now = new Date();
      
      const totalDays = differenceInDays(cycleEnd, cycleStart);
      const daysUsed = Math.max(0, differenceInDays(now, cycleStart));
      const daysRemaining = Math.max(0, differenceInDays(cycleEnd, now));
      const progressPercentage = totalDays > 0 ? Math.min(100, (daysUsed / totalDays) * 100) : 0;

      // 9. Filtrar agendamentos do ciclo atual
      const cycleRealAppointments = realAppointments.filter(apt => {
        const aptDate = parseISO(apt.created_at);
        return aptDate >= cycleStart && aptDate < cycleEnd;
      });

      // 10. Calcular estatísticas mensais
      const currentMonth = new Date();
      const monthStart = startOfMonth(currentMonth);
      const monthEnd = endOfMonth(currentMonth);

      const monthlyRealAppointments = realAppointments.filter(apt => {
        const aptDate = parseISO(apt.appointment_date);
        return aptDate >= monthStart && aptDate <= monthEnd;
      });

      const revenue = monthlyRealAppointments.reduce((sum, apt) => sum + (apt.total_price || apt.price || 0), 0);
      const realClients = new Set(monthlyRealAppointments.map(apt => apt.client_id || apt.client_name)).size;
      const conversionRate = monthlyRealAppointments.length > 0 ? (monthlyRealAppointments.length / (monthlyRealAppointments.length + 5)) * 100 : 0;

      // 11. Processar dados mensais para gráfico
      const monthlyData = this.processMonthlyData(realAppointments, allAppointments || []);

      // 12. Próximos agendamentos reais
      const upcomingReal = realAppointments
        .filter(apt => new Date(apt.appointment_date) > new Date())
        .slice(0, 5)
        .map(apt => ({
          ...apt,
          formattedDate: format(parseISO(apt.appointment_date), "dd 'de' MMMM", { locale: ptBR }),
          formattedTime: apt.appointment_time
        }));

      // 13. Atividades recentes reais
      const recentRealActivities = this.processRecentActivities(automationLogs || [], realAppointments);

      // 14. Calcular qualidade dos dados
      const totalAppointments = allAppointments?.length || 0;
      const realAppointmentsCount = realAppointments.length;
      const testDataFiltered = totalAppointments - realAppointmentsCount;
      const realDataPercentage = totalAppointments > 0 ? (realAppointmentsCount / totalAppointments) * 100 : 0;

      const dashboardData: RealDashboardData = {
        cycleMetrics: {
          appointments: {
            real: cycleRealAppointments.length,
            total: planLimits.appointments_used || 0,
            limit: planLimits.appointments_limit || 0,
            percentage: planLimits.appointments_limit > 0 ? (cycleRealAppointments.length / planLimits.appointments_limit) * 100 : 0
          },
          whatsapp: {
            real: realWhatsAppMessages.length,
            total: planLimits.whatsapp_messages_used || 0,
            limit: planLimits.whatsapp_messages_limit || 0,
            percentage: planLimits.whatsapp_messages_limit > 0 ? (realWhatsAppMessages.length / planLimits.whatsapp_messages_limit) * 100 : 0
          },
          clients: {
            real: clients?.length || 0,
            total: clients?.length || 0,
            limit: planLimits.clients_limit || 0
          },
          services: {
            real: services?.length || 0,
            total: services?.length || 0,
            limit: planLimits.services_limit || 0
          }
        },
        cycleInfo: {
          startDate: planLimits.current_period_start,
          endDate: planLimits.current_period_end,
          daysUsed,
          totalDays,
          daysRemaining,
          progressPercentage
        },
        monthlyStats: {
          revenue,
          realAppointments: monthlyRealAppointments.length,
          realClients,
          conversionRate
        },
        chartData: monthlyData,
        upcomingRealAppointments: upcomingReal,
        recentRealActivities: recentRealActivities.slice(0, 6),
        dataQuality: {
          totalAppointments,
          realAppointments: realAppointmentsCount,
          testDataFiltered,
          realDataPercentage,
          lastUpdated: new Date().toISOString()
        }
      };

      // Salvar no cache
      this.cache.set(userId, {
        data: dashboardData,
        timestamp: Date.now()
      });

      console.log('✅ Dados reais do dashboard carregados:', {
        agendamentosReais: realAppointmentsCount,
        agendamentosTotal: totalAppointments,
        whatsappReais: realWhatsAppMessages.length,
        qualidadeDados: `${realDataPercentage.toFixed(1)}%`
      });

      return dashboardData;

    } catch (error) {
      console.error('❌ Erro ao buscar dados reais do dashboard:', error);
      throw error;
    }
  }

  /**
   * Processa dados mensais para gráfico
   */
  private static processMonthlyData(realAppointments: any[], allAppointments: any[]) {
    const monthlyRevenue = new Array(12).fill(0);
    const monthlyRealAppointments = new Array(12).fill(0);
    const monthlyTotalAppointments = new Array(12).fill(0);

    const currentYear = new Date().getFullYear();

    // Processar agendamentos reais
    realAppointments.forEach(apt => {
      const aptDate = parseISO(apt.appointment_date);
      if (aptDate.getFullYear() === currentYear) {
        const month = aptDate.getMonth();
        monthlyRevenue[month] += apt.total_price || apt.price || 0;
        monthlyRealAppointments[month] += 1;
      }
    });

    // Processar todos os agendamentos
    allAppointments.forEach(apt => {
      const aptDate = parseISO(apt.appointment_date);
      if (aptDate.getFullYear() === currentYear) {
        const month = aptDate.getMonth();
        monthlyTotalAppointments[month] += 1;
      }
    });

    return {
      monthlyRevenue,
      monthlyRealAppointments,
      monthlyTotalAppointments
    };
  }

  /**
   * Processa atividades recentes reais
   */
  private static processRecentActivities(logs: any[], realAppointments: any[]) {
    return logs
      .filter(log => {
        // Filtrar apenas atividades relacionadas a dados reais
        if (isRealWhatsAppMessage(log)) return true;
        
        // Para outros tipos de atividade, verificar se está relacionada a agendamento real
        let eventData = {};
        try {
          eventData = typeof log.event_data === 'string' ? JSON.parse(log.event_data) : log.event_data || {};
        } catch (e) {
          return false;
        }

        // Se tem appointment_id, verificar se é de agendamento real
        if (eventData.appointment_id) {
          return realAppointments.some(apt => apt.id === eventData.appointment_id);
        }

        return false;
      })
      .map(log => {
        let eventData = {};
        try {
          eventData = typeof log.event_data === 'string' ? JSON.parse(log.event_data) : log.event_data || {};
        } catch (e) {
          // ignore
        }

        return {
          id: log.id,
          description: this.getEventDescription(log.event_type),
          status: log.status === 'success' ? 'success' : 'error',
          relativeTime: this.getRelativeTime(log.created_at),
          clientName: eventData.client_name || 'Cliente não identificado',
          clientPhone: eventData.phone || 'Telefone não disponível',
          type: 'real'
        };
      });
  }

  /**
   * Obtém descrição do evento
   */
  private static getEventDescription(eventType: string): string {
    const descriptions: { [key: string]: string } = {
      'REMINDER_SENT': 'Lembrete enviado via WhatsApp',
      'CONFIRMATION_SENT': 'Confirmação enviada via WhatsApp',
      'MESSAGE_SENT': 'Mensagem enviada via WhatsApp',
      'appointment_confirmed': 'Agendamento confirmado',
      'appointment_cancelled': 'Agendamento cancelado',
      'appointment_rescheduled': 'Agendamento reagendado'
    };
    return descriptions[eventType] || eventType;
  }

  /**
   * Obtém tempo relativo
   */
  private static getRelativeTime(timestamp: string): string {
    const date = parseISO(timestamp);
    const now = new Date();
    const diffInHours = Math.abs(now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 1) {
      return 'Há poucos minutos';
    } else if (diffInHours < 24) {
      return `Há ${Math.floor(diffInHours)} horas`;
    } else {
      return format(date, "dd 'de' MMMM", { locale: ptBR });
    }
  }

  /**
   * Limpa cache para um usuário
   */
  static clearCache(userId: string): void {
    this.cache.delete(userId);
  }

  /**
   * Limpa todo o cache
   */
  static clearAllCache(): void {
    this.cache.clear();
  }
}

export const realDataDashboardService = RealDataDashboardService;