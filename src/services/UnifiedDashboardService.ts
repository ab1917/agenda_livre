import { supabase } from '@/integrations/supabase/client';
import { differenceInDays, parseISO, format, startOfMonth, endOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { retrySupabaseCall } from '@/utils/networkUtils';

/**
 * Interface unificada para dados do dashboard
 * Esta é a fonte única da verdade para todos os cards
 */
export interface UnifiedDashboardData {
  // Informações do ciclo de cobrança (fonte única)
  billingCycle: {
    start: string;
    end: string;
    daysUsed: number;
    daysRemaining: number;
    totalDays: number;
    progressPercentage: number;
    isActive: boolean;
    nextBillingDate: string;
  };

  // Métricas de uso (baseadas no ciclo atual)
  usage: {
    appointments: {
      used: number;
      limit: number;
      remaining: number;
      percentage: number;
      inCurrentMonth: number;
      inCurrentCycle: number;
    };
    whatsappMessages: {
      used: number;
      limit: number;
      remaining: number;
      percentage: number;
      inCurrentMonth: number;
      inCurrentCycle: number;
      confirmationsSent: number;
    };
    clients: {
      total: number;
      limit: number;
      remaining: number;
      percentage: number;
      newInCycle: number;
      activeInMonth: number;
    };
    services: {
      total: number;
      active: number;
      limit: number;
      remaining: number;
      percentage: number;
    };
  };

  // Informações financeiras
  financial: {
    monthlyRevenue: number;
    currentPlanValue: number;
    lastPaymentDate: string | null;
    lastPaymentAmount: number;
    billingStatus: 'active' | 'past_due' | 'canceled' | 'trialing';
    paymentMethod: string | null;
  };

  // Informações da assinatura
  subscription: {
    planId: string;
    planName: string;
    planCode: string;
    status: string;
    isActive: boolean;
    cancelAtPeriodEnd: boolean;
  };

  // Atividades recentes (unificadas)
  activities: {
    recent: DashboardActivity[];
    whatsappMessages: number;
    appointmentsCreated: number;
    clientsAdded: number;
  };

  // Estatísticas mensais para gráficos
  monthlyStats: {
    revenue: number[];
    appointments: number[];
    clients: number[];
    whatsappMessages: number[];
    months: string[];
  };

  // Metadados da qualidade dos dados
  metadata: {
    lastUpdated: string;
    dataSource: 'unified' | 'fallback';
    corrections: string[];
    cacheStatus: 'fresh' | 'stale';
  };
}

export interface DashboardActivity {
  id: string;
  type: 'appointment' | 'whatsapp' | 'client' | 'payment';
  description: string;
  timestamp: string;
  relativeTime: string;
  status: 'success' | 'error' | 'info';
  metadata?: Record<string, any>;
}

/**
 * Serviço unificado para dados do dashboard
 * Centraliza todas as fontes de dados e garante consistência
 */
class UnifiedDashboardService {
  private cache = new Map<string, { data: UnifiedDashboardData; timestamp: number }>();
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutos

  /**
   * Obtém dados unificados do dashboard para um usuário
   */
  async getDashboardData(userId: string, forceRefresh = false): Promise<UnifiedDashboardData> {
    const cacheKey = `dashboard_${userId}`;
    const cached = this.cache.get(cacheKey);

    // Verificar cache válido
    if (!forceRefresh && cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return {
        ...cached.data,
        metadata: {
          ...(cached.data?.metadata ?? { lastUpdated: new Date().toISOString(), dataSource: 'fallback', corrections: [], cacheStatus: 'fresh' }),
          cacheStatus: 'fresh'
        }
      };
    }

    try {
      console.log('📊 Carregando dados unificados do dashboard para:', userId);

      // Buscar dados de múltiplas fontes em paralelo
      const [
        planLimitsData,
        subscriptionData,
        stripePaymentData,
        appointmentsData,
        whatsappData,
        clientsData,
        servicesData,
        professionalData
      ] = await Promise.allSettled([
        this.getPlanLimitsData(userId),
        this.getSubscriptionData(userId),
        this.getStripePaymentData(userId),
        this.getAppointmentsData(userId),
        this.getWhatsAppData(userId),
        this.getClientsData(userId),
        this.getServicesData(userId),
        this.getProfessionalData(userId)
      ]);

      // Processar resultados
      const planLimits = planLimitsData.status === 'fulfilled' ? planLimitsData.value : null;
      const subscription = subscriptionData.status === 'fulfilled' ? subscriptionData.value : null;
      const stripePayment = stripePaymentData.status === 'fulfilled' ? stripePaymentData.value : null;
      const appointments = appointmentsData.status === 'fulfilled' ? appointmentsData.value : [];
      const whatsapp = whatsappData.status === 'fulfilled' ? whatsappData.value : [];
      const clients = clientsData.status === 'fulfilled' ? clientsData.value : [];
      const services = servicesData.status === 'fulfilled' ? servicesData.value : [];
      const professional = professionalData.status === 'fulfilled' ? professionalData.value : null;

      // Processar dados unificados
      const unifiedData = this.processUnifiedData({
        planLimits,
        subscription,
        stripePayment,
        appointments,
        whatsapp,
        clients,
        services,
        professional,
        userId
      });

      // Armazenar no cache
      this.cache.set(cacheKey, {
        data: unifiedData,
        timestamp: Date.now()
      });

      console.log('✅ Dados unificados processados:', {
        ciclo: `${unifiedData.billingCycle.daysUsed}/${unifiedData.billingCycle.totalDays} dias`,
        agendamentos: `${unifiedData.usage.appointments.used}/${unifiedData.usage.appointments.limit}`,
        whatsapp: `${unifiedData.usage.whatsappMessages.used}/${unifiedData.usage.whatsappMessages.limit}`,
        clientes: `${unifiedData.usage.clients.total}/${unifiedData.usage.clients.limit}`,
        servicos: `${unifiedData.usage.services.total}/${unifiedData.usage.services.limit}`
      });

      return unifiedData;

    } catch (error) {
      console.error('❌ Erro ao carregar dados unificados:', error);
      
      // Tentar usar cache stale se disponível
      if (cached) {
        return {
          ...cached.data,
          metadata: {
            ...(cached.data?.metadata ?? { lastUpdated: new Date().toISOString(), dataSource: 'fallback', corrections: [], cacheStatus: 'stale' }),
            cacheStatus: 'stale',
            corrections: [
              ...((cached.data?.metadata?.corrections ?? [])),
              'Using stale cache due to error'
            ]
          }
        };
      }

      throw error;
    }
  }

  /**
   * Busca dados de plan_limits (fonte primária para limites)
   */
  private async getPlanLimitsData(userId: string): Promise<any> {
    try {
      // Usar função unificada que já está funcionando
      const { data, error } = await retrySupabaseCall(() => 
        supabase.rpc('get_unified_dashboard_metrics', { p_user_id: userId })
      );

      if (!error && data) {
        // Converter para formato esperado
        return {
          appointments_used: data.usage?.appointments?.used || 0,
          appointments_limit: data.usage?.appointments?.limit || 0,
          whatsapp_messages_used: data.usage?.whatsapp?.used || 0,
          whatsapp_messages_limit: data.usage?.whatsapp?.limit || 0,
          clients_limit: data.usage?.clients?.limit || 0,
          services_limit: data.usage?.services?.limit || 0,
          current_period_start: data.billing_cycle?.start,
          current_period_end: data.billing_cycle?.end,
          plan_name: data.subscription?.plan_name
        };
      }
    } catch (rpcError) {
      console.warn('RPC não disponível, buscando plan_limits diretamente...', rpcError);
    }

    // Fallback para busca direta
    const { data, error } = await retrySupabaseCall(() => 
      supabase
        .from('plan_limits')
        .select('*')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })
        .limit(1)
        .single()
    );

    if (error) throw error;
    return data;
  }

  /**
   * Busca dados de assinatura
   */
  private async getSubscriptionData(userId: string): Promise<any> {
    const { data, error } = await retrySupabaseCall(() => 
      supabase
        .from('subscriptions')
        .select(`
          *,
          plans(id, code, name, price)
        `)
        .eq('user_id', userId)
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(1)
        .single()
    );

    if (error && error.code !== 'PGRST116') throw error;
    return data;
  }

  /**
   * Busca dados de pagamentos do Stripe
   */
  private async getStripePaymentData(userId: string): Promise<any> {
    const { data, error } = await retrySupabaseCall(() => 
      supabase
        .from('stripe_payments')
        .select('*')
        .eq('user_id', userId)
        .order('payment_date', { ascending: false })
        .limit(1)
        .maybeSingle()
    );

    if (error) console.warn('Erro ao buscar dados do Stripe:', error);
    return data;
  }

  /**
   * Busca dados de agendamentos
   */
  private async getAppointmentsData(userId: string): Promise<any[]> {
    // Primeiro buscar professional_id
    const { data: professional, error: profError } = await retrySupabaseCall(() => 
      supabase
        .from('professionals')
        .select('id')
        .eq('user_id', userId)
        .single()
    );

    if (profError) return [];

    // Buscar agendamentos dos últimos 12 meses
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

    const { data, error } = await retrySupabaseCall(() => 
      supabase
        .from('appointments')
        .select('*')
        .eq('professional_id', professional.id)
        .gte('created_at', oneYearAgo.toISOString())
        .order('created_at', { ascending: false })
    );

    if (error) throw error;
    return data || [];
  }

  /**
   * Busca dados de WhatsApp
   */
  private async getWhatsAppData(userId: string): Promise<any[]> {
    const { data: professional, error: profError } = await retrySupabaseCall(() => 
      supabase
        .from('professionals')
        .select('id')
        .eq('user_id', userId)
        .single()
    );

    if (profError) return [];

    // Buscar logs de automação dos últimos 12 meses
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

    const { data, error } = await retrySupabaseCall(() => 
      supabase
        .from('automation_logs')
        .select('*')
        .eq('professional_id', professional.id)
        .gte('created_at', oneYearAgo.toISOString())
        .order('created_at', { ascending: false })
    );

    if (error) throw error;
    return data || [];
  }

  /**
   * Busca dados de clientes
   */
  private async getClientsData(userId: string): Promise<any[]> {
    const { data, error } = await retrySupabaseCall(() => 
      supabase
        .from('clients')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
    );

    if (error) throw error;
    return data || [];
  }

  /**
   * Busca dados de serviços
   */
  private async getServicesData(userId: string): Promise<any[]> {
    const { data: professional, error: profError } = await retrySupabaseCall(() => 
      supabase
        .from('professionals')
        .select('id')
        .eq('user_id', userId)
        .single()
    );

    if (profError) return [];

    const { data, error } = await retrySupabaseCall(() => 
      supabase
        .from('services')
        .select('*')
        .eq('professional_id', professional.id)
        .order('created_at', { ascending: false })
    );

    if (error) throw error;
    return data || [];
  }

  /**
   * Busca dados do profissional
   */
  private async getProfessionalData(userId: string): Promise<any> {
    const { data, error } = await retrySupabaseCall(() => 
      supabase
        .from('professionals')
        .select('*')
        .eq('user_id', userId)
        .single()
    );

    if (error) throw error;
    return data;
  }

  /**
   * Processa todos os dados em uma estrutura unificada
   */
  private processUnifiedData(rawData: {
    planLimits: any;
    subscription: any;
    stripePayment: any;
    appointments: any[];
    whatsapp: any[];
    clients: any[];
    services: any[];
    professional: any;
    userId: string;
  }): UnifiedDashboardData {
    const corrections: string[] = [];
    const now = new Date();

    // Processar ciclo de cobrança (fonte única da verdade)
    const billingCycle = this.processBillingCycle(rawData.planLimits, rawData.stripePayment, corrections, rawData.subscription);

    // Processar métricas de uso baseadas no ciclo
    const usage = this.processUsageMetrics(rawData, billingCycle, corrections);

    // Processar informações financeiras
    const financial = this.processFinancialData(rawData.stripePayment, rawData.appointments, rawData.subscription);

    // Processar informações da assinatura
    const subscription = this.processSubscriptionData(rawData.subscription);

    // Processar atividades recentes
    const activities = this.processActivities(rawData.appointments, rawData.whatsapp, rawData.clients);

    // Processar estatísticas mensais
    const monthlyStats = this.processMonthlyStats(rawData.appointments, rawData.whatsapp, rawData.clients);

    return {
      billingCycle,
      usage,
      financial,
      subscription,
      activities,
      monthlyStats,
      metadata: {
        lastUpdated: now.toISOString(),
        dataSource: 'unified',
        corrections,
        cacheStatus: 'fresh'
      }
    };
  }

  /**
   * Processa informações do ciclo de cobrança
   */
  private processBillingCycle(planLimits: any, stripePayment: any, corrections: string[], subscription?: any): UnifiedDashboardData['billingCycle'] {
    let start: string;
    let end: string;

    // 1. Prioridade máxima: subscription (dados diretos do Stripe via webhook)
    if (subscription?.current_period_start && subscription?.current_period_end) {
      start = subscription.current_period_start;
      end = subscription.current_period_end;
      corrections.push('Using subscription data for billing cycle');
    // 2. Fallback: plan_limits (sincronizado com subscription)
    } else if (planLimits?.current_period_start && planLimits?.current_period_end) {
      start = planLimits.current_period_start;
      end = planLimits.current_period_end;
      corrections.push('Using plan_limits data for billing cycle');
    // 3. Fallback: stripe_payments
    } else if (stripePayment?.period_start && stripePayment?.period_end) {
      start = stripePayment.period_start;
      end = stripePayment.period_end;
      corrections.push('Using Stripe payment data for billing cycle');
    } else {
      // Fallback para ciclo mensal atual
      const now = new Date();
      const startOfCurrentMonth = startOfMonth(now);
      const endOfCurrentMonth = endOfMonth(now);
      start = startOfCurrentMonth.toISOString();
      end = endOfCurrentMonth.toISOString();
      corrections.push('Using fallback monthly cycle');
    }

    const startDate = parseISO(start);
    const endDate = parseISO(end);
    const now = new Date();

    // Incluir o dia atual no cálculo (adicionar 1 aos dias)
    const totalDays = differenceInDays(endDate, startDate) + 1;
    const daysUsed = Math.max(0, differenceInDays(now, startDate) + 1);
    const daysRemaining = Math.max(0, differenceInDays(endDate, now));
    const progressPercentage = totalDays > 0 ? Math.round((daysUsed / totalDays) * 100) : 0;
    const isActive = now >= startDate && now <= endDate;

    return {
      start,
      end,
      daysUsed,
      daysRemaining,
      totalDays,
      progressPercentage,
      isActive,
      nextBillingDate: end
    };
  }

  /**
   * Processa métricas de uso
   */
  private processUsageMetrics(rawData: any, billingCycle: any, corrections: string[]): UnifiedDashboardData['usage'] {
    const cycleStart = parseISO(billingCycle.start);
    const cycleEnd = parseISO(billingCycle.end);
    const monthStart = startOfMonth(new Date());
    const monthEnd = endOfMonth(new Date());

    // Agendamentos
    const appointmentsInCycle = rawData.appointments.filter((apt: any) => {
      const createdAt = parseISO(apt.created_at);
      return createdAt >= cycleStart && createdAt <= cycleEnd;
    });

    const appointmentsInMonth = rawData.appointments.filter((apt: any) => {
      const createdAt = parseISO(apt.created_at);
      return createdAt >= monthStart && createdAt <= monthEnd;
    });

    const appointmentsUsed = appointmentsInCycle.length || rawData.planLimits?.appointments_used || 0;
    const appointmentsLimit = rawData.planLimits?.appointments_limit || 100;

    // WhatsApp
    const whatsappInCycle = rawData.whatsapp.filter((msg: any) => {
      const createdAt = parseISO(msg.created_at);
      return createdAt >= cycleStart && createdAt <= cycleEnd;
    });

    const whatsappInMonth = rawData.whatsapp.filter((msg: any) => {
      const createdAt = parseISO(msg.created_at);
      return createdAt >= monthStart && createdAt <= monthEnd;
    });

    const whatsappUsed = whatsappInCycle.length || rawData.planLimits?.whatsapp_messages_used || 0;
    const whatsappLimit = rawData.planLimits?.whatsapp_messages_limit || 500;

    const confirmationsSent = whatsappInCycle.filter((msg: any) => 
      msg.event_type === 'confirmation' || msg.event_type === 'whatsapp_confirmation_sent'
    ).length;

    // Clientes
    const clientsInCycle = rawData.clients.filter((client: any) => {
      const createdAt = parseISO(client.created_at);
      return createdAt >= cycleStart && createdAt <= cycleEnd;
    });

    const clientsInMonth = rawData.clients.filter((client: any) => {
      const createdAt = parseISO(client.created_at);
      return createdAt >= monthStart && createdAt <= monthEnd;
    });

    const clientsTotal = rawData.clients.length;
    const clientsLimit = rawData.planLimits?.clients_limit || 1000;

    // Serviços
    const servicesTotal = rawData.services.length;
    const servicesActive = rawData.services.filter((service: any) => service.is_active !== false).length;
    const servicesLimit = rawData.planLimits?.services_limit || 50;

    return {
      appointments: {
        used: appointmentsUsed,
        limit: appointmentsLimit,
        remaining: Math.max(0, appointmentsLimit - appointmentsUsed),
        percentage: appointmentsLimit > 0 ? Math.round((appointmentsUsed / appointmentsLimit) * 100) : 0,
        inCurrentMonth: appointmentsInMonth.length,
        inCurrentCycle: appointmentsInCycle.length
      },
      whatsappMessages: {
        used: whatsappUsed,
        limit: whatsappLimit,
        remaining: Math.max(0, whatsappLimit - whatsappUsed),
        percentage: whatsappLimit > 0 ? Math.round((whatsappUsed / whatsappLimit) * 100) : 0,
        inCurrentMonth: whatsappInMonth.length,
        inCurrentCycle: whatsappInCycle.length,
        confirmationsSent
      },
      clients: {
        total: clientsTotal,
        limit: clientsLimit,
        remaining: Math.max(0, clientsLimit - clientsTotal),
        percentage: clientsLimit > 0 ? Math.round((clientsTotal / clientsLimit) * 100) : 0,
        newInCycle: clientsInCycle.length,
        activeInMonth: clientsInMonth.length
      },
      services: {
        total: servicesTotal,
        active: servicesActive,
        limit: servicesLimit,
        remaining: Math.max(0, servicesLimit - servicesTotal),
        percentage: servicesLimit > 0 ? Math.round((servicesTotal / servicesLimit) * 100) : 0
      }
    };
  }

  /**
   * Processa informações financeiras
   */
  private processFinancialData(stripePayment: any, appointments: any[], subscription: any): UnifiedDashboardData['financial'] {
    const currentMonth = new Date();
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);

    // Calcular receita mensal baseada em agendamentos
    const monthlyRevenue = appointments
      .filter(apt => {
        const createdAt = parseISO(apt.created_at);
        return createdAt >= monthStart && createdAt <= monthEnd;
      })
      .reduce((sum, apt) => sum + (apt.total_price || apt.price || 0), 0);

    // Priorizar preço da subscription (fonte mais confiável) sobre stripe_payments
    const planPrice = subscription?.plans?.price ?? (stripePayment?.amount_cents ? stripePayment.amount_cents / 100 : 0);

    return {
      monthlyRevenue,
      currentPlanValue: planPrice,
      lastPaymentDate: stripePayment?.payment_date || null,
      lastPaymentAmount: stripePayment?.amount_cents ? stripePayment.amount_cents / 100 : 0,
      billingStatus: this.determineBillingStatus(subscription, stripePayment),
      paymentMethod: stripePayment?.payment_method || null
    };
  }

  /**
   * Processa informações da assinatura
   */
  private processSubscriptionData(subscription: any): UnifiedDashboardData['subscription'] {
    if (!subscription) {
      return {
        planId: 'free',
        planName: 'Plano Gratuito',
        planCode: 'FREE',
        status: 'active',
        isActive: true,
        cancelAtPeriodEnd: false
      };
    }

    const plan = subscription.plans || {};

    return {
      planId: subscription.plan_id,
      planName: plan.name || 'Plano Atual',
      planCode: plan.code || 'UNKNOWN',
      status: subscription.status,
      isActive: subscription.status === 'active',
      cancelAtPeriodEnd: subscription.cancel_at_period_end || false
    };
  }

  /**
   * Processa atividades recentes
   */
  private processActivities(appointments: any[], whatsapp: any[], clients: any[]): UnifiedDashboardData['activities'] {
    const activities: DashboardActivity[] = [];

    // Adicionar agendamentos recentes
    appointments.slice(0, 5).forEach(apt => {
      activities.push({
        id: apt.id,
        type: 'appointment',
        description: `Agendamento criado para ${apt.client_name || 'Cliente'}`,
        timestamp: apt.created_at,
        relativeTime: this.getRelativeTime(apt.created_at),
        status: 'success',
        metadata: { appointmentId: apt.id, clientName: apt.client_name }
      });
    });

    // Adicionar mensagens WhatsApp recentes
    whatsapp.slice(0, 5).forEach(msg => {
      activities.push({
        id: msg.id,
        type: 'whatsapp',
        description: this.getWhatsAppDescription(msg.event_type),
        timestamp: msg.created_at,
        relativeTime: this.getRelativeTime(msg.created_at),
        status: msg.error_message ? 'error' : 'success',
        metadata: { eventType: msg.event_type, errorMessage: msg.error_message }
      });
    });

    // Adicionar clientes recentes
    clients.slice(0, 3).forEach(client => {
      activities.push({
        id: client.id,
        type: 'client',
        description: `Cliente ${client.name || 'Novo cliente'} adicionado`,
        timestamp: client.created_at,
        relativeTime: this.getRelativeTime(client.created_at),
        status: 'success',
        metadata: { clientId: client.id, clientName: client.name }
      });
    });

    // Ordenar por timestamp
    activities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return {
      recent: activities.slice(0, 10),
      whatsappMessages: whatsapp.length,
      appointmentsCreated: appointments.length,
      clientsAdded: clients.length
    };
  }

  /**
   * Processa estatísticas mensais para gráficos
   */
  private processMonthlyStats(appointments: any[], whatsapp: any[], clients: any[]): UnifiedDashboardData['monthlyStats'] {
    const months = [];
    const revenue = [];
    const appointmentCounts = [];
    const clientCounts = [];
    const whatsappCounts = [];

    // Últimos 12 meses
    for (let i = 11; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const monthStart = startOfMonth(date);
      const monthEnd = endOfMonth(date);

      months.push(format(date, 'MMM', { locale: ptBR }));

      // Receita do mês
      const monthRevenue = appointments
        .filter(apt => {
          const createdAt = parseISO(apt.created_at);
          return createdAt >= monthStart && createdAt <= monthEnd;
        })
        .reduce((sum, apt) => sum + (apt.total_price || apt.price || 0), 0);
      revenue.push(monthRevenue);

      // Agendamentos do mês
      const monthAppointments = appointments.filter(apt => {
        const createdAt = parseISO(apt.created_at);
        return createdAt >= monthStart && createdAt <= monthEnd;
      }).length;
      appointmentCounts.push(monthAppointments);

      // Clientes do mês
      const monthClients = clients.filter(client => {
        const createdAt = parseISO(client.created_at);
        return createdAt >= monthStart && createdAt <= monthEnd;
      }).length;
      clientCounts.push(monthClients);

      // WhatsApp do mês
      const monthWhatsapp = whatsapp.filter(msg => {
        const createdAt = parseISO(msg.created_at);
        return createdAt >= monthStart && createdAt <= monthEnd;
      }).length;
      whatsappCounts.push(monthWhatsapp);
    }

    return {
      revenue,
      appointments: appointmentCounts,
      clients: clientCounts,
      whatsappMessages: whatsappCounts,
      months
    };
  }

  /**
   * Determina status de cobrança
   */
  private determineBillingStatus(subscription: any, stripePayment: any): 'active' | 'past_due' | 'canceled' | 'trialing' {
    if (!subscription) return 'trialing';
    if (subscription.status === 'canceled') return 'canceled';
    if (stripePayment?.status === 'failed') return 'past_due';
    return 'active';
  }

  /**
   * Obtém tempo relativo
   */
  private getRelativeTime(timestamp: string): string {
    const date = parseISO(timestamp);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));

    if (diffInHours < 1) return 'Agora há pouco';
    if (diffInHours < 24) return `Há ${diffInHours} hora${diffInHours > 1 ? 's' : ''}`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `Há ${diffInDays} dia${diffInDays > 1 ? 's' : ''}`;
    
    return format(date, 'dd/MM/yyyy', { locale: ptBR });
  }

  /**
   * Obtém descrição para eventos WhatsApp
   */
  private getWhatsAppDescription(eventType: string): string {
    const descriptions: Record<string, string> = {
      'confirmation': 'Confirmação enviada via WhatsApp',
      'reminder': 'Lembrete enviado via WhatsApp',
      'whatsapp_message_sent': 'Mensagem WhatsApp enviada',
      'whatsapp_confirmation_sent': 'Confirmação WhatsApp enviada'
    };

    return descriptions[eventType] || 'Atividade WhatsApp';
  }

  /**
   * Invalida cache para um usuário
   */
  invalidateCache(userId: string): void {
    const cacheKey = `dashboard_${userId}`;
    this.cache.delete(cacheKey);
  }

  /**
   * Limpa cache expirado
   */
  cleanExpiredCache(): void {
    const now = Date.now();
    for (const [key, cache] of this.cache.entries()) {
      if (now - cache.timestamp > this.CACHE_TTL * 2) {
        this.cache.delete(key);
      }
    }
  }
}

// Instância singleton
export const unifiedDashboardService = new UnifiedDashboardService();

// Limpar cache expirado a cada 10 minutos
setInterval(() => {
  unifiedDashboardService.cleanExpiredCache();
}, 10 * 60 * 1000);
