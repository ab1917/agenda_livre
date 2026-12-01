import { supabase } from '@/integrations/supabase/client';
import { differenceInDays, parseISO, isValid, addMonths } from 'date-fns';

/**
 * Interface para métricas do dashboard baseadas no ciclo de plan_limits
 */
export interface CycleDashboardMetrics {
  // Período do ciclo
  cycleInfo: {
    startDate: string;
    endDate: string;
    totalDays: number;
    daysUsed: number;
    daysRemaining: number;
    progressPercentage: number;
  };
  
  // Métricas de WhatsApp
  whatsapp: {
    confirmationsSent: number;
    totalMessages: number;
    limit: number;
    remaining: number;
    usagePercentage: number;
  };
  
  // Métricas de Agendamentos
  appointments: {
    totalAppointments: number;
    uniqueClients: number;
    limit: number;
    remaining: number;
    usagePercentage: number;
  };
  
  // Métricas de Serviços
  services: {
    totalServices: number;
    activeServices: number;
    limit: number;
    remaining: number;
  };
  
  // Métricas de Clientes
  clients: {
    totalClients: number;
    newClientsInCycle: number;
    returningClients: number;
    clientRetentionRate: number;
  };
  
  // Qualidade dos dados
  dataQuality: {
    isValid: boolean;
    corrections: string[];
    lastUpdated: string;
  };
}

/**
 * Serviço para calcular métricas do dashboard baseadas no ciclo de plan_limits
 */
export class DashboardMetricsService {
  private corrections: string[] = [];

  /**
   * Calcula todas as métricas do dashboard baseadas no ciclo atual
   */
  async calculateCycleMetrics(userId: string): Promise<CycleDashboardMetrics | null> {
    this.corrections = [];
    
    try {
      // 1. Buscar dados da plan_limits (fonte de verdade)
      const planLimitsData = await this.getPlanLimitsData(userId);
      
      if (!planLimitsData) {
        console.warn('Plan limits não encontrado para usuário:', userId);
        return null;
      }

      // 2. Validar e extrair período do ciclo
      const cycleInfo = this.extractCycleInfo(planLimitsData);
      
      // 3. Calcular métricas baseadas no período do ciclo
      const [whatsappMetrics, appointmentMetrics, servicesMetrics, clientsMetrics] = await Promise.all([
        this.calculateWhatsAppMetrics(userId, cycleInfo, planLimitsData),
        this.calculateAppointmentMetrics(userId, cycleInfo, planLimitsData),
        this.calculateServicesMetrics(userId, planLimitsData),
        this.calculateClientsMetrics(userId, cycleInfo)
      ]);

      return {
        cycleInfo,
        whatsapp: whatsappMetrics,
        appointments: appointmentMetrics,
        services: servicesMetrics,
        clients: clientsMetrics,
        dataQuality: {
          isValid: this.corrections.length === 0,
          corrections: [...this.corrections],
          lastUpdated: new Date().toISOString()
        }
      };
      
    } catch (error) {
      console.error('Erro ao calcular métricas do dashboard:', error);
      return null;
    }
  }

  /**
   * Busca dados da plan_limits para o usuário
   */
  private async getPlanLimitsData(userId: string) {
    const { data, error } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .limit(1);
    
    if (error) {
      console.error('Erro ao buscar plan_limits:', error);
      return null;
    }
    
    return data?.[0] || null;
  }

  /**
   * Extrai informações do ciclo baseado em plan_limits
   * CORREÇÃO: Considera a lógica de cobrança baseada no último pagamento
   */
  private extractCycleInfo(planLimitsData: any) {
    const startDate = planLimitsData.current_period_start;
    const endDate = planLimitsData.current_period_end;
    
    // Validar datas
    const startValid = this.validateDate(startDate);
    const endValid = this.validateDate(endDate);
    
    if (!startValid.isValid || !endValid.isValid) {
      this.corrections.push('Datas do ciclo inválidas, calculando baseado no último pagamento');
      
      // CORREÇÃO: Tentar usar data de último pagamento ou criação para manter consistência
      const lastPaymentDate = this.getLastPaymentDateFromPlanLimits(planLimitsData);
      if (lastPaymentDate) {
        const nextBillingDate = this.calculateNextBillingFromLastPayment(lastPaymentDate);
        const currentPeriodStart = addMonths(nextBillingDate, -1);
        
        return this.calculateCycleInfo(currentPeriodStart.toISOString(), nextBillingDate.toISOString());
      }
      
      // Fallback final
      const now = new Date();
      const fallbackStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const fallbackEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      
      return this.calculateCycleInfo(fallbackStart.toISOString(), fallbackEnd.toISOString());
    }
    
    return this.calculateCycleInfo(startDate, endDate);
  }

  /**
   * Calcula informações do ciclo
   */
  private calculateCycleInfo(startDate: string, endDate: string) {
    const start = parseISO(startDate);
    const end = parseISO(endDate);
    const now = new Date();
    
    const totalDays = Math.max(1, differenceInDays(end, start));
    const daysUsed = Math.max(0, differenceInDays(now, start));
    const daysRemaining = Math.max(0, differenceInDays(end, now));
    const progressPercentage = Math.min(100, Math.round((daysUsed / totalDays) * 100));
    
    return {
      startDate,
      endDate,
      totalDays,
      daysUsed,
      daysRemaining,
      progressPercentage
    };
  }

  /**
   * Calcula métricas de WhatsApp baseadas no ciclo
   */
  private async calculateWhatsAppMetrics(userId: string, cycleInfo: any, planLimitsData: any) {
    try {
      // Primeiro, buscar o professional_id do usuário
      const { data: professional, error: profError } = await supabase
        .from('professionals')
        .select('id')
        .eq('user_id', userId)
        .single();

      if (profError || !professional) {
        console.warn('Professional não encontrado para usuário:', userId);
        return {
          confirmationsSent: 0,
          totalMessages: planLimitsData.whatsapp_messages_used || 0,
          limit: planLimitsData.whatsapp_messages_limit || 0,
          remaining: Math.max(0, (planLimitsData.whatsapp_messages_limit || 0) - (planLimitsData.whatsapp_messages_used || 0)),
          usagePercentage: 0
        };
      }

      const professionalId = professional.id;

      // Buscar mensagens de confirmação no período do ciclo
      const { data: confirmations, error: confirmError } = await supabase
        .from('automation_logs')
        .select('id, created_at, event_type')
        .eq('professional_id', professionalId)
        .eq('event_type', 'confirmation')
        .gte('created_at', cycleInfo.startDate)
        .lte('created_at', cycleInfo.endDate);

      const confirmationsSent = confirmations?.length || 0;
      
      // Buscar total de mensagens WhatsApp no período
      const { data: allMessages, error: messagesError } = await supabase
        .from('automation_logs')
        .select('id, created_at, event_type')
        .eq('professional_id', professionalId)
        .in('event_type', ['whatsapp_message_sent', 'confirmation', 'reminder'])
        .gte('created_at', cycleInfo.startDate)
        .lte('created_at', cycleInfo.endDate);

      const totalMessages = allMessages?.length || 0;
      const limit = planLimitsData.whatsapp_messages_limit || 0;
      const remaining = Math.max(0, limit - totalMessages);
      const usagePercentage = limit > 0 ? Math.round((totalMessages / limit) * 100) : 0;

      // Verificar e sincronizar com plan_limits
      const planLimitsUsed = planLimitsData.whatsapp_messages_used || 0;
      if (Math.abs(totalMessages - planLimitsUsed) > 0) {
        this.corrections.push(`Discrepância em mensagens WhatsApp: calculado=${totalMessages}, plan_limits=${planLimitsUsed}`);
        // Atualizar plan_limits se necessário
        await this.syncWhatsAppCounts(userId, totalMessages);
      }

      return {
        confirmationsSent,
        totalMessages: Math.max(totalMessages, planLimitsUsed), // Usar o maior valor
        limit,
        remaining,
        usagePercentage
      };
      
    } catch (error) {
      console.error('Erro ao calcular métricas WhatsApp:', error);
      this.corrections.push('Erro ao calcular métricas WhatsApp');
      
      return {
        confirmationsSent: 0,
        totalMessages: planLimitsData.whatsapp_messages_used || 0,
        limit: planLimitsData.whatsapp_messages_limit || 0,
        remaining: Math.max(0, (planLimitsData.whatsapp_messages_limit || 0) - (planLimitsData.whatsapp_messages_used || 0)),
        usagePercentage: 0
      };
    }
  }

  /**
   * Calcula métricas de agendamentos baseadas no ciclo
   */
  private async calculateAppointmentMetrics(userId: string, cycleInfo: any, planLimitsData: any) {
    try {
      // Primeiro, buscar o professional_id do usuário
      const { data: professional, error: profError } = await supabase
        .from('professionals')
        .select('id')
        .eq('user_id', userId)
        .single();

      if (profError || !professional) {
        console.warn('Professional não encontrado para usuário:', userId);
        return {
          totalAppointments: planLimitsData.appointments_used || 0,
          uniqueClients: 0,
          limit: planLimitsData.appointments_limit || 0,
          remaining: Math.max(0, (planLimitsData.appointments_limit || 0) - (planLimitsData.appointments_used || 0)),
          usagePercentage: 0
        };
      }

      const professionalId = professional.id;

      // Buscar agendamentos no período do ciclo
      const { data: appointments, error } = await supabase
        .from('appointments')
        .select('id, client_id, client_name, created_at, appointment_date')
        .eq('professional_id', professionalId)
        .gte('created_at', cycleInfo.startDate)
        .lte('created_at', cycleInfo.endDate);

      const totalAppointments = appointments?.length || 0;
      
      // Calcular clientes únicos
      const uniqueClientIds = new Set();
      appointments?.forEach(apt => {
        if (apt.client_id) {
          uniqueClientIds.add(apt.client_id);
        } else if (apt.client_name) {
          uniqueClientIds.add(apt.client_name.toLowerCase().trim());
        }
      });
      
      const uniqueClients = uniqueClientIds.size;
      const limit = planLimitsData.appointments_limit || 0;
      const remaining = Math.max(0, limit - totalAppointments);
      const usagePercentage = limit > 0 ? Math.round((totalAppointments / limit) * 100) : 0;

      // Verificar discrepância com plan_limits
      const planLimitsUsed = planLimitsData.appointments_used || 0;
      if (Math.abs(totalAppointments - planLimitsUsed) > 2) {
        this.corrections.push(`Discrepância em agendamentos: calculado=${totalAppointments}, plan_limits=${planLimitsUsed}`);
      }

      return {
        totalAppointments: Math.max(totalAppointments, planLimitsUsed),
        uniqueClients,
        limit,
        remaining,
        usagePercentage
      };
      
    } catch (error) {
      console.error('Erro ao calcular métricas de agendamentos:', error);
      this.corrections.push('Erro ao calcular métricas de agendamentos');
      
      return {
        totalAppointments: planLimitsData.appointments_used || 0,
        uniqueClients: 0,
        limit: planLimitsData.appointments_limit || 0,
        remaining: Math.max(0, (planLimitsData.appointments_limit || 0) - (planLimitsData.appointments_used || 0)),
        usagePercentage: 0
      };
    }
  }

  /**
   * Calcula métricas de serviços
   */
  private async calculateServicesMetrics(userId: string, planLimitsData: any) {
    try {
      // Primeiro, buscar o professional_id do usuário
      const { data: professional, error: profError } = await supabase
        .from('professionals')
        .select('id')
        .eq('user_id', userId)
        .single();

      if (profError || !professional) {
        console.warn('Professional não encontrado para usuário:', userId);
        return {
          totalServices: 0,
          activeServices: 0,
          limit: planLimitsData.services_limit || 100,
          remaining: planLimitsData.services_limit || 100
        };
      }

      const professionalId = professional.id;

      // Buscar serviços do usuário
      const { data: services, error } = await supabase
        .from('services')
        .select('id, name, is_active, created_at')
        .eq('professional_id', professionalId);

      const totalServices = services?.length || 0;
      const activeServices = services?.filter(service => service.is_active !== false).length || 0;
      const limit = planLimitsData.services_limit || 100; // Valor padrão se não definido
      const remaining = Math.max(0, limit - totalServices);

      return {
        totalServices,
        activeServices,
        limit,
        remaining
      };
      
    } catch (error) {
      console.error('Erro ao calcular métricas de serviços:', error);
      this.corrections.push('Erro ao calcular métricas de serviços');
      
      return {
        totalServices: 0,
        activeServices: 0,
        limit: planLimitsData.services_limit || 100,
        remaining: planLimitsData.services_limit || 100
      };
    }
  }

  /**
   * Calcula métricas de clientes baseadas no ciclo
   */
  private async calculateClientsMetrics(userId: string, cycleInfo: any) {
    try {
      // Primeiro, buscar o professional_id do usuário
      const { data: professional, error: profError } = await supabase
        .from('professionals')
        .select('id')
        .eq('user_id', userId)
        .single();

      if (profError || !professional) {
        console.warn('Professional não encontrado para usuário:', userId);
        return {
          totalClients: 0,
          newClientsInCycle: 0,
          returningClients: 0,
          clientRetentionRate: 0
        };
      }

      const professionalId = professional.id;

      // Buscar todos os agendamentos para análise de clientes
      const { data: allAppointments, error: allError } = await supabase
        .from('appointments')
        .select('id, client_id, client_name, created_at, appointment_date')
        .eq('professional_id', professionalId);

      // Buscar agendamentos no ciclo atual
      const { data: cycleAppointments, error: cycleError } = await supabase
        .from('appointments')
        .select('id, client_id, client_name, created_at, appointment_date')
        .eq('professional_id', professionalId)
        .gte('created_at', cycleInfo.startDate)
        .lte('created_at', cycleInfo.endDate);

      // Calcular clientes únicos totais
      const allUniqueClients = new Set();
      allAppointments?.forEach(apt => {
        if (apt.client_id) {
          allUniqueClients.add(apt.client_id);
        } else if (apt.client_name) {
          allUniqueClients.add(apt.client_name.toLowerCase().trim());
        }
      });

      // Calcular clientes no ciclo atual
      const cycleUniqueClients = new Set();
      const cycleClientIds = new Set();
      
      cycleAppointments?.forEach(apt => {
        if (apt.client_id) {
          cycleUniqueClients.add(apt.client_id);
          cycleClientIds.add(apt.client_id);
        } else if (apt.client_name) {
          const normalizedName = apt.client_name.toLowerCase().trim();
          cycleUniqueClients.add(normalizedName);
          cycleClientIds.add(normalizedName);
        }
      });

      // Calcular clientes novos vs recorrentes
      const clientsBeforeCycle = new Set();
      allAppointments?.forEach(apt => {
        const createdDate = parseISO(apt.created_at);
        const cycleStart = parseISO(cycleInfo.startDate);
        
        if (createdDate < cycleStart) {
          if (apt.client_id) {
            clientsBeforeCycle.add(apt.client_id);
          } else if (apt.client_name) {
            clientsBeforeCycle.add(apt.client_name.toLowerCase().trim());
          }
        }
      });

      let newClientsInCycle = 0;
      let returningClients = 0;

      cycleClientIds.forEach(clientId => {
        if (clientsBeforeCycle.has(clientId)) {
          returningClients++;
        } else {
          newClientsInCycle++;
        }
      });

      const totalClients = allUniqueClients.size;
      const clientRetentionRate = totalClients > 0 ? Math.round((returningClients / cycleUniqueClients.size) * 100) : 0;

      return {
        totalClients,
        newClientsInCycle,
        returningClients,
        clientRetentionRate
      };
      
    } catch (error) {
      console.error('Erro ao calcular métricas de clientes:', error);
      this.corrections.push('Erro ao calcular métricas de clientes');
      
      return {
        totalClients: 0,
        newClientsInCycle: 0,
        returningClients: 0,
        clientRetentionRate: 0
      };
    }
  }

  /**
   * Sincroniza contagem de mensagens WhatsApp com plan_limits
   */
  private async syncWhatsAppCounts(userId: string, totalMessages: number) {
    try {
      const { error } = await supabase
        .from('plan_limits')
        .update({ whatsapp_messages_used: totalMessages })
        .eq('user_id', userId);

      if (error) {
        console.error('Erro ao sincronizar contagem WhatsApp:', error);
        this.corrections.push('Erro ao sincronizar contagem WhatsApp');
      } else {
        console.log(`✅ Contagem WhatsApp sincronizada: ${totalMessages} mensagens`);
      }
    } catch (error) {
      console.error('Erro ao sincronizar contagem WhatsApp:', error);
      this.corrections.push('Erro ao sincronizar contagem WhatsApp');
    }
  }

  /**
   * Valida uma string de data
   */
  private validateDate(dateString: string): { isValid: boolean; date: Date } {
    try {
      const date = parseISO(dateString);
      return {
        isValid: isValid(date) && date.getFullYear() > 1970,
        date
      };
    } catch {
      return {
        isValid: false,
        date: new Date()
      };
    }
  }

  /**
   * Força atualização das métricas recalculando tudo
   */
  async refreshMetrics(userId: string): Promise<CycleDashboardMetrics | null> {
    console.log('🔄 Forçando atualização das métricas do dashboard...');
    return this.calculateCycleMetrics(userId);
  }

  /**
   * Verifica se as métricas precisam ser atualizadas
   */
  shouldRefreshMetrics(lastCalculated: string): boolean {
    const lastCalc = parseISO(lastCalculated);
    const now = new Date();
    const hoursSinceLastCalc = (now.getTime() - lastCalc.getTime()) / (1000 * 60 * 60);
    
    // Atualizar a cada 2 horas
    return hoursSinceLastCalc >= 2;
  }

  /**
   * NOVO: Obtém a data do último pagamento dos dados de plan_limits
   * Interpreta os dados da plan_limits para determinar quando foi o último pagamento
   */
  private getLastPaymentDateFromPlanLimits(planLimitsData: any): Date | null {
    // 1. Se current_period_start é válido, usar como base do último ciclo de pagamento
    if (planLimitsData.current_period_start) {
      const validation = this.validateDate(planLimitsData.current_period_start);
      if (validation.isValid && !this.isEpochIssue(validation.date)) {
        // O current_period_start representa quando o último ciclo de pagamento começou
        return validation.date;
      }
    }
    
    // 2. Usar created_at como data de adesão (primeiro pagamento)
    if (planLimitsData.created_at) {
      const validation = this.validateDate(planLimitsData.created_at);
      if (validation.isValid && !this.isEpochIssue(validation.date)) {
        return validation.date;
      }
    }
    
    // 3. Usar updated_at como proxy (pode indicar renovação recente)
    if (planLimitsData.updated_at) {
      const validation = this.validateDate(planLimitsData.updated_at);
      if (validation.isValid && !this.isEpochIssue(validation.date)) {
        // Só usar se foi atualizado recentemente (últimos 35 dias)
        const daysSinceUpdate = differenceInDays(new Date(), validation.date);
        if (daysSinceUpdate <= 35) {
          return validation.date;
        }
      }
    }
    
    return null;
  }

  /**
   * NOVO: Calcula a próxima data de cobrança baseada no último pagamento
   * Mantém o mesmo dia do mês para consistência
   */
  private calculateNextBillingFromLastPayment(lastPaymentDate: Date): Date {
    const now = new Date();
    const paymentDay = lastPaymentDate.getDate();
    
    // Calcular quantos meses se passaram desde o último pagamento
    let nextBillingDate = new Date(lastPaymentDate);
    
    // Avançar mês a mês até encontrar uma data futura
    while (nextBillingDate <= now) {
      nextBillingDate = addMonths(nextBillingDate, 1);
      
      // Ajustar para o mesmo dia do mês (lidar com meses com diferentes números de dias)
      const targetMonth = nextBillingDate.getMonth();
      const targetYear = nextBillingDate.getFullYear();
      
      // Verificar se o dia existe no mês de destino
      const lastDayOfTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
      const adjustedDay = Math.min(paymentDay, lastDayOfTargetMonth);
      
      nextBillingDate = new Date(targetYear, targetMonth, adjustedDay);
    }
    
    return nextBillingDate;
  }

  /**
   * NOVO: Verifica se há problema de epoch time (datas de 1969/1970)
   */
  private isEpochIssue(date: Date): boolean {
    return date.getFullYear() <= 1970;
  }
}

/**
 * Instância singleton do serviço
 */
export const dashboardMetricsService = new DashboardMetricsService();