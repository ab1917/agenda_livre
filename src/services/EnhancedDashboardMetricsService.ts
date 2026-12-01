import { supabaseClientManager, OperationResult } from './SupabaseClientManager';
import { stripePaymentService } from './StripePaymentService';
import { dateFormatterService } from './DateFormatterService';
import { differenceInDays, parseISO, addMonths, isValid } from 'date-fns';

/**
 * Interface para métricas aprimoradas do dashboard
 */
export interface EnhancedDashboardMetrics {
  // Dados básicos do ciclo
  cycleInfo: {
    startDate: string;
    endDate: string;
    daysUsed: number;
    totalDays: number;
    daysRemaining: number;
    progressPercentage: number;
  };
  
  // Métricas de uso
  usage: {
    appointments: {
      used: number;
      limit: number;
      remaining: number;
      percentage: number;
      trend: 'up' | 'down' | 'stable';
      dailyAverage: number;
    };
    whatsapp: {
      used: number;
      limit: number;
      remaining: number;
      percentage: number;
      trend: 'up' | 'down' | 'stable';
      dailyAverage: number;
      confirmations: number;
    };
  };
  
  // Métricas financeiras
  financial: {
    currentPlanValue: number;
    nextBillingDate: string | null;
    paymentHistory: StripePaymentRecord[];
    billingStatus: 'active' | 'past_due' | 'canceled' | 'trialing';
  };
  
  // Informações de clientes e serviços
  business: {
    clients: {
      total: number;
      newInCycle: number;
      returning: number;
      retentionRate: number;
    };
    services: {
      total: number;
      active: number;
      limit: number;
      remaining: number;
    };
  };
  
  // Qualidade dos dados
  dataQuality: {
    score: 'high' | 'medium' | 'low';
    sources: string[];
    corrections: string[];
    lastUpdated: string;
    cacheStatus: 'fresh' | 'stale' | 'expired';
  };
}

/**
 * Interface para registro de pagamento do Stripe
 */
export interface StripePaymentRecord {
  id: string;
  userId: string;
  stripePaymentId: string;
  amount: number;
  currency: string;
  status: 'succeeded' | 'pending' | 'failed';
  paymentDate: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  planCode: string;
  metadata: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

/**
 * Cache para métricas
 */
interface MetricsCache {
  data: EnhancedDashboardMetrics;
  timestamp: number;
  ttl: number;
}

/**
 * Serviço aprimorado de métricas do dashboard
 * Usa service role key para acesso completo aos dados
 */
class EnhancedDashboardMetricsService {
  private cache = new Map<string, MetricsCache>();
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutos
  private readonly STALE_TTL = 10 * 60 * 1000; // 10 minutos

  /**
   * Calcula métricas completas do dashboard para um usuário
   */
  async calculateEnhancedMetrics(userId: string): Promise<EnhancedDashboardMetrics> {
    const cacheKey = `metrics_${userId}`;
    const cached = this.cache.get(cacheKey);
    
    // Verificar cache válido
    if (cached && Date.now() - cached.timestamp < cached.ttl) {
      return {
        ...cached.data,
        dataQuality: {
          ...cached.data.dataQuality,
          cacheStatus: 'fresh'
        }
      };
    }

    try {
      console.log('📊 Calculando métricas aprimoradas para usuário:', userId);
      
      // Buscar dados usando service role quando possível
      const [
        planLimitsResult,
        stripeDataResult,
        appointmentsResult,
        whatsappResult,
        clientsResult,
        servicesResult
      ] = await Promise.allSettled([
        this.getPlanLimitsData(userId),
        this.getStripePaymentData(userId),
        this.getAppointmentsData(userId),
        this.getWhatsAppData(userId),
        this.getClientsData(userId),
        this.getServicesData(userId)
      ]);

      // Processar resultados
      const planLimits = planLimitsResult.status === 'fulfilled' ? planLimitsResult.value : null;
      const stripeData = stripeDataResult.status === 'fulfilled' ? stripeDataResult.value : null;
      const appointments = appointmentsResult.status === 'fulfilled' ? appointmentsResult.value : null;
      const whatsapp = whatsappResult.status === 'fulfilled' ? whatsappResult.value : null;
      const clients = clientsResult.status === 'fulfilled' ? clientsResult.value : null;
      const services = servicesResult.status === 'fulfilled' ? servicesResult.value : null;

      // Calcular métricas
      const metrics = this.processMetrics({
        planLimits,
        stripeData,
        appointments,
        whatsapp,
        clients,
        services,
        userId
      });

      // Armazenar no cache
      this.cache.set(cacheKey, {
        data: metrics,
        timestamp: Date.now(),
        ttl: this.CACHE_TTL
      });

      return metrics;

    } catch (error) {
      console.error('❌ Erro ao calcular métricas aprimoradas:', error);
      
      // Tentar usar cache stale se disponível
      if (cached && Date.now() - cached.timestamp < this.STALE_TTL) {
        return {
          ...cached.data,
          dataQuality: {
            ...cached.data.dataQuality,
            cacheStatus: 'stale',
            corrections: [...cached.data.dataQuality.corrections, 'Using stale cache due to error']
          }
        };
      }

      throw error;
    }
  }

  /**
   * Busca dados de plan_limits usando service role
   */
  private async getPlanLimitsData(userId: string): Promise<OperationResult<any>> {
    return supabaseClientManager.executeWithQualityInfo(
      // Operação com service role
      async (client) => {
        const { data, error } = await client
          .from('plan_limits')
          .select('*')
          .eq('user_id', userId)
          .order('updated_at', { ascending: false })
          .limit(1)
          .single();
        
        if (error) throw error;
        return data;
      },
      // Fallback com cliente anônimo
      async (client) => {
        const { data, error } = await client
          .rpc('get_unified_dashboard_metrics', { p_user_id: userId });
        
        if (error) throw error;
        
        // Converter dados unificados para formato esperado
        if (data) {
          return {
            appointments_used: data.usage?.appointments?.used || 0,
            appointments_limit: data.usage?.appointments?.limit || 0,
            whatsapp_messages_used: data.usage?.whatsapp?.used || 0,
            whatsapp_messages_limit: data.usage?.whatsapp?.limit || 0,
            current_period_start: data.billing_cycle?.start,
            current_period_end: data.billing_cycle?.end,
            plan_name: data.subscription?.plan_name
          };
        }
        return data;
      },
      ['Using plan_limits data as primary source']
    );
  }

  /**
   * Busca dados de pagamentos do Stripe
   */
  private async getStripePaymentData(userId: string): Promise<OperationResult<StripePaymentRecord | null>> {
    return supabaseClientManager.executeWithQualityInfo(
      // Operação com service role
      async (client) => {
        const { data, error } = await client
          .from('stripe_payments')
          .select('*')
          .eq('user_id', userId)
          .order('payment_date', { ascending: false })
          .limit(1)
          .maybeSingle();
        
        if (error) throw error;
        return data;
      },
      // Fallback - sem dados de pagamento
      async () => {
        return null;
      },
      ['Attempting to use stripe_payments as primary billing source']
    );
  }

  /**
   * Busca dados de agendamentos
   */
  private async getAppointmentsData(userId: string): Promise<OperationResult<any[]>> {
    return supabaseClientManager.executeWithQualityInfo(
      // Operação com service role
      async (client) => {
        // Primeiro buscar professional_id
        const { data: professional, error: profError } = await client
          .from('professionals')
          .select('id')
          .eq('user_id', userId)
          .single();
        
        if (profError) throw profError;

        // Buscar ciclo atual do plan_limits (registro mais recente)
        const { data: planLimitsRow } = await client
          .from('plan_limits')
          .select('current_period_start, current_period_end')
          .eq('user_id', userId)
          .order('updated_at', { ascending: false })
          .limit(1)
          .single();

        // Usar ciclo real do plan_limits, ou fallback para início do mês
        const cycleStart = planLimitsRow?.current_period_start || this.getCurrentCycleStart();
        const cycleEnd = planLimitsRow?.current_period_end;

        let query = client
          .from('appointments')
          .select('id, client_id, client_name, created_at, appointment_date')
          .eq('professional_id', professional.id)
          .gte('created_at', cycleStart);

        if (cycleEnd) {
          query = query.lte('created_at', cycleEnd);
        }

        const { data, error } = await query;
        
        if (error) throw error;
        return data || [];
      },
      // Fallback com dados limitados
      async (client) => {
        const { data: professional, error: profError } = await client
          .from('professionals')
          .select('id')
          .eq('user_id', userId)
          .single();
        
        if (profError) return [];

        // Buscar ciclo atual do plan_limits no fallback também
        const { data: planLimitsRow } = await client
          .from('plan_limits')
          .select('current_period_start, current_period_end')
          .eq('user_id', userId)
          .order('updated_at', { ascending: false })
          .limit(1)
          .single();

        const cycleStart = planLimitsRow?.current_period_start || this.getCurrentCycleStart();
        const cycleEnd = planLimitsRow?.current_period_end;

        let query = client
          .from('appointments')
          .select('id, client_name, appointment_date')
          .eq('professional_id', professional.id)
          .gte('created_at', cycleStart);

        if (cycleEnd) {
          query = query.lte('created_at', cycleEnd);
        }

        const { data, error } = await query;
        return data || [];
      }
    );
  }

  /**
   * Busca dados de WhatsApp
   */
  private async getWhatsAppData(userId: string): Promise<OperationResult<any[]>> {
    return supabaseClientManager.executeWithQualityInfo(
      // Operação com service role
      async (client) => {
        const { data: professional, error: profError } = await client
          .from('professionals')
          .select('id')
          .eq('user_id', userId)
          .single();
        
        if (profError) throw profError;

        const cycleStart = this.getCurrentCycleStart();
        const { data, error } = await client
          .from('automation_logs')
          .select('id, created_at, event_type')
          .eq('professional_id', professional.id)
          .in('event_type', ['whatsapp_message_sent', 'confirmation', 'reminder'])
          .gte('created_at', cycleStart);
        
        if (error) throw error;
        return data || [];
      },
      // Fallback
      async (client) => {
        const { data: professional, error: profError } = await client
          .from('professionals')
          .select('id')
          .eq('user_id', userId)
          .single();
        
        if (profError) return [];

        const { data, error } = await client
          .from('automation_logs')
          .select('id, event_type')
          .eq('professional_id', professional.id)
          .eq('event_type', 'confirmation')
          .limit(50);
        
        return data || [];
      }
    );
  }

  /**
   * Busca dados de clientes
   */
  private async getClientsData(userId: string): Promise<OperationResult<any[]>> {
    return supabaseClientManager.executeWithQualityInfo(
      async (client) => {
        const { data, error } = await client
          .from('clients')
          .select('id, created_at')
          .eq('user_id', userId);
        
        if (error) throw error;
        return data || [];
      },
      async (client) => {
        const { data, error } = await client
          .from('clients')
          .select('id')
          .eq('user_id', userId);
        
        return data || [];
      }
    );
  }

  /**
   * Busca dados de serviços
   */
  private async getServicesData(userId: string): Promise<OperationResult<any[]>> {
    return supabaseClientManager.executeWithQualityInfo(
      async (client) => {
        const { data: professional, error: profError } = await client
          .from('professionals')
          .select('id')
          .eq('user_id', userId)
          .single();
        
        if (profError) throw profError;

        const { data, error } = await client
          .from('services')
          .select('id, name, is_active, created_at')
          .eq('professional_id', professional.id);
        
        if (error) throw error;
        return data || [];
      },
      async (client) => {
        const { data: professional, error: profError } = await client
          .from('professionals')
          .select('id')
          .eq('user_id', userId)
          .single();
        
        if (profError) return [];

        const { data, error } = await client
          .from('services')
          .select('id, is_active')
          .eq('professional_id', professional.id);
        
        return data || [];
      }
    );
  }

  /**
   * Processa todos os dados coletados em métricas
   */
  private processMetrics(data: {
    planLimits: OperationResult<any> | null;
    stripeData: OperationResult<StripePaymentRecord | null> | null;
    appointments: OperationResult<any[]> | null;
    whatsapp: OperationResult<any[]> | null;
    clients: OperationResult<any[]> | null;
    services: OperationResult<any[]> | null;
    userId: string;
  }): EnhancedDashboardMetrics {
    const corrections: string[] = [];
    const sources: string[] = [];

    // Processar dados do plano
    const planData = data.planLimits?.data || {};
    if (data.planLimits) {
      sources.push(`plan_limits (${data.planLimits.source})`);
      corrections.push(...data.planLimits.corrections);
    }

    // Processar dados do Stripe
    const stripePayment = data.stripeData?.data;
    if (data.stripeData) {
      sources.push(`stripe_payments (${data.stripeData.source})`);
      corrections.push(...data.stripeData.corrections);
    }

    // Calcular informações do ciclo
    const cycleInfo = this.calculateCycleInfo(planData, stripePayment);
    
    // Processar agendamentos
    const appointmentsData = data.appointments?.data || [];
    const appointmentMetrics = this.calculateAppointmentMetrics(appointmentsData, planData, cycleInfo);
    
    // Processar WhatsApp
    const whatsappData = data.whatsapp?.data || [];
    const whatsappMetrics = this.calculateWhatsAppMetrics(whatsappData, planData, cycleInfo);
    
    // Processar clientes
    const clientsData = data.clients?.data || [];
    const clientMetrics = this.calculateClientMetrics(clientsData, cycleInfo);
    
    // Processar serviços
    const servicesData = data.services?.data || [];
    const serviceMetrics = this.calculateServiceMetrics(servicesData, planData);

    // Calcular qualidade geral dos dados
    const dataQuality = this.assessDataQuality(sources, corrections);

    return {
      cycleInfo,
      usage: {
        appointments: appointmentMetrics,
        whatsapp: whatsappMetrics
      },
      financial: {
        currentPlanValue: stripePayment?.amount || 0,
        nextBillingDate: cycleInfo.endDate,
        paymentHistory: stripePayment ? [stripePayment] : [],
        billingStatus: this.determineBillingStatus(planData, stripePayment)
      },
      business: {
        clients: clientMetrics,
        services: serviceMetrics
      },
      dataQuality: {
        ...dataQuality,
        sources,
        corrections,
        lastUpdated: new Date().toISOString(),
        cacheStatus: 'fresh'
      }
    };
  }

  /**
   * Calcula informações do ciclo de cobrança
   */
  private calculateCycleInfo(planData: any, stripePayment?: StripePaymentRecord | null): EnhancedDashboardMetrics['cycleInfo'] {
    let startDate: string;
    let endDate: string;

    // Priorizar dados do Stripe se disponíveis
    if (stripePayment && stripePayment.currentPeriodStart && stripePayment.currentPeriodEnd) {
      startDate = stripePayment.currentPeriodStart;
      endDate = stripePayment.currentPeriodEnd;
    } else if (planData.current_period_start && planData.current_period_end) {
      startDate = planData.current_period_start;
      endDate = planData.current_period_end;
    } else {
      // Fallback para ciclo mensal atual
      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      startDate = start.toISOString();
      endDate = end.toISOString();
    }

    const start = parseISO(startDate);
    const end = parseISO(endDate);
    const now = new Date();

    const totalDays = differenceInDays(end, start);
    const daysUsed = Math.max(0, differenceInDays(now, start));
    const daysRemaining = Math.max(0, differenceInDays(end, now));
    const progressPercentage = totalDays > 0 ? Math.round((daysUsed / totalDays) * 100) : 0;

    return {
      startDate,
      endDate,
      daysUsed,
      totalDays,
      daysRemaining,
      progressPercentage
    };
  }

  /**
   * Calcula métricas de agendamentos
   */
  private calculateAppointmentMetrics(appointments: any[], planData: any, cycleInfo: any): EnhancedDashboardMetrics['usage']['appointments'] {
    const used = appointments.length;
    const limit = planData.appointments_limit || 100;
    const remaining = Math.max(0, limit - used);
    const percentage = limit > 0 ? Math.round((used / limit) * 100) : 0;
    const dailyAverage = cycleInfo.daysUsed > 0 ? used / cycleInfo.daysUsed : 0;

    return {
      used,
      limit,
      remaining,
      percentage,
      trend: 'stable', // TODO: Calcular tendência baseada em dados históricos
      dailyAverage: Math.round(dailyAverage * 100) / 100
    };
  }

  /**
   * Calcula métricas de WhatsApp
   */
  private calculateWhatsAppMetrics(whatsappLogs: any[], planData: any, cycleInfo: any): EnhancedDashboardMetrics['usage']['whatsapp'] {
    const used = whatsappLogs.length;
    const confirmations = whatsappLogs.filter(log => log.event_type === 'confirmation').length;
    const limit = planData.whatsapp_messages_limit || 500;
    const remaining = Math.max(0, limit - used);
    const percentage = limit > 0 ? Math.round((used / limit) * 100) : 0;
    const dailyAverage = cycleInfo.daysUsed > 0 ? used / cycleInfo.daysUsed : 0;

    return {
      used,
      limit,
      remaining,
      percentage,
      trend: 'stable',
      dailyAverage: Math.round(dailyAverage * 100) / 100,
      confirmations
    };
  }

  /**
   * Calcula métricas de clientes
   */
  private calculateClientMetrics(clients: any[], cycleInfo: any): EnhancedDashboardMetrics['business']['clients'] {
    const total = clients.length;
    const cycleStart = parseISO(cycleInfo.startDate);
    
    const newInCycle = clients.filter(client => {
      if (!client.created_at) return false;
      const createdAt = parseISO(client.created_at);
      return createdAt >= cycleStart;
    }).length;

    const returning = total - newInCycle;
    const retentionRate = total > 0 ? Math.round((returning / total) * 100) : 0;

    return {
      total,
      newInCycle,
      returning,
      retentionRate
    };
  }

  /**
   * Calcula métricas de serviços
   */
  private calculateServiceMetrics(services: any[], planData: any): EnhancedDashboardMetrics['business']['services'] {
    const total = services.length;
    const active = services.filter(service => service.is_active !== false).length;
    const limit = planData.services_limit || 10;
    const remaining = Math.max(0, limit - total);

    return {
      total,
      active,
      limit,
      remaining
    };
  }

  /**
   * Determina status de cobrança
   */
  private determineBillingStatus(planData: any, stripePayment?: StripePaymentRecord | null): 'active' | 'past_due' | 'canceled' | 'trialing' {
    if (stripePayment) {
      if (stripePayment.status === 'succeeded') return 'active';
      if (stripePayment.status === 'failed') return 'past_due';
    }
    
    if (planData.plan_code === 'FREE') return 'trialing';
    
    return 'active';
  }

  /**
   * Avalia qualidade geral dos dados
   */
  private assessDataQuality(sources: string[], corrections: string[]): { score: 'high' | 'medium' | 'low' } {
    let score = 0;
    
    // Pontuação baseada nas fontes
    if (sources.some(s => s.includes('service_role'))) score += 3;
    if (sources.some(s => s.includes('stripe_payments'))) score += 2;
    if (sources.some(s => s.includes('plan_limits'))) score += 1;
    
    // Penalizar por correções
    score -= corrections.length * 0.5;
    
    if (score >= 4) return { score: 'high' };
    if (score >= 2) return { score: 'medium' };
    return { score: 'low' };
  }

  /**
   * Obtém início do ciclo atual
   */
  private getCurrentCycleStart(): string {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    return startOfMonth.toISOString();
  }

  /**
   * Invalida cache para um usuário
   */
  invalidateCache(userId: string): void {
    const cacheKey = `metrics_${userId}`;
    this.cache.delete(cacheKey);
  }

  /**
   * Limpa cache expirado
   */
  cleanExpiredCache(): void {
    const now = Date.now();
    for (const [key, cache] of this.cache.entries()) {
      if (now - cache.timestamp > this.STALE_TTL) {
        this.cache.delete(key);
      }
    }
  }
}

// Instância singleton
export const enhancedDashboardMetricsService = new EnhancedDashboardMetricsService();

// Limpar cache expirado a cada 15 minutos
setInterval(() => {
  enhancedDashboardMetricsService.cleanExpiredCache();
}, 15 * 60 * 1000);