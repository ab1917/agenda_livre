import { supabaseClientManager, OperationResult } from './SupabaseClientManager';
import { dateFormatterService } from './DateFormatterService';
import { differenceInDays, parseISO, addMonths, isValid } from 'date-fns';

/**
 * Interface para dados de pagamento do Stripe
 */
export interface StripePaymentData {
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
 * Interface para histórico de pagamentos processado
 */
export interface PaymentHistoryData {
  payments: StripePaymentData[];
  totalPaid: number;
  lastPaymentDate: string | null;
  nextBillingDate: string | null;
  currentPeriod: {
    start: string;
    end: string;
    daysRemaining: number;
    isActive: boolean;
  };
  statistics: {
    totalPayments: number;
    averageAmount: number;
    successRate: number;
    monthlySpend: number;
  };
}

/**
 * Interface para dados completos de subscription com Stripe
 */
export interface EnhancedSubscriptionData {
  // Dados básicos da subscription
  subscription: {
    id: string;
    status: string;
    planCode: string;
    planName: string;
    cancelAtPeriodEnd: boolean;
    canceledAt: string | null;
  };
  
  // Dados de pagamento do Stripe
  payment: {
    lastPayment: StripePaymentData | null;
    history: StripePaymentData[];
    nextBillingDate: string | null;
    currentAmount: number;
    currency: string;
  };
  
  // Período atual
  period: {
    start: string;
    end: string;
    daysUsed: number;
    daysRemaining: number;
    totalDays: number;
    progressPercentage: number;
  };
  
  // Limites e uso
  limits: {
    appointments: {
      used: number;
      limit: number;
      remaining: number;
      percentage: number;
    };
    whatsapp: {
      used: number;
      limit: number;
      remaining: number;
      percentage: number;
    };
  };
  
  // Qualidade dos dados
  dataQuality: {
    score: 'high' | 'medium' | 'low';
    sources: string[];
    corrections: string[];
    lastUpdated: string;
  };
}

/**
 * Serviço para integração de dados de pagamento do Stripe
 */
class StripePaymentDataService {
  /**
   * Busca histórico completo de pagamentos para um usuário
   */
  async getPaymentHistory(userId: string): Promise<OperationResult<PaymentHistoryData>> {
    return supabaseClientManager.executeWithQualityInfo(
      // Operação com service role
      async (client) => {
        const { data: payments, error } = await client
          .from('stripe_payments')
          .select('*')
          .eq('user_id', userId)
          .order('payment_date', { ascending: false });
        
        if (error) throw error;
        
        return this.processPaymentHistory(payments || []);
      },
      // Fallback com cliente anônimo (usa RLS do usuário autenticado)
      async (client) => {
        const { data: payments, error } = await client
          .from('stripe_payments')
          .select('*')
          .eq('user_id', userId)
          .order('payment_date', { ascending: false });
        
        if (error) throw error;
        
        return this.processPaymentHistory(payments || []);
      },
      ['Fetching payment history from stripe_payments']
    );
  }

  /**
   * Busca último pagamento para um usuário
   */
  async getLastPayment(userId: string): Promise<OperationResult<StripePaymentData | null>> {
    return supabaseClientManager.executeWithQualityInfo(
      // Operação com service role
      async (client) => {
        const { data: payment, error } = await client
          .from('stripe_payments')
          .select('*')
          .eq('user_id', userId)
          .order('payment_date', { ascending: false })
          .limit(1)
          .maybeSingle();
        
        if (error) throw error;
        return payment;
      },
      // Fallback
      async () => {
        return null;
      },
      ['Fetching last payment from stripe_payments table']
    );
  }

  /**
   * Busca dados completos de subscription com integração Stripe
   */
  async getEnhancedSubscriptionData(userId: string): Promise<EnhancedSubscriptionData> {
    try {
      console.log('🔍 Buscando dados completos de subscription para usuário:', userId);

      // Buscar dados em paralelo
      const [
        subscriptionResult,
        planLimitsResult,
        paymentHistoryResult
      ] = await Promise.allSettled([
        this.getSubscriptionData(userId),
        this.getPlanLimitsData(userId),
        this.getPaymentHistory(userId)
      ]);

      // Processar resultados
      const subscription = subscriptionResult.status === 'fulfilled' ? subscriptionResult.value.data : null;
      const planLimits = planLimitsResult.status === 'fulfilled' ? planLimitsResult.value.data : null;
      const paymentHistory = paymentHistoryResult.status === 'fulfilled' ? paymentHistoryResult.value.data : null;

      // Compilar correções
      const corrections: string[] = [];
      const sources: string[] = [];

      if (subscriptionResult.status === 'fulfilled') {
        corrections.push(...subscriptionResult.value.corrections);
        sources.push(`subscription (${subscriptionResult.value.source})`);
      }
      if (planLimitsResult.status === 'fulfilled') {
        corrections.push(...planLimitsResult.value.corrections);
        sources.push(`plan_limits (${planLimitsResult.value.source})`);
      }
      if (paymentHistoryResult.status === 'fulfilled') {
        corrections.push(...paymentHistoryResult.value.corrections);
        sources.push(`stripe_payments (${paymentHistoryResult.value.source})`);
      }

      // Calcular período atual — passar subscription para priorizar current_period_end
      const period = this.calculateCurrentPeriod(paymentHistory, planLimits, subscription);
      
      // Calcular limites
      const limits = this.calculateLimits(planLimits);

      // Avaliar qualidade dos dados
      const dataQuality = this.assessDataQuality(sources, corrections);

      return {
        subscription: {
          id: subscription?.id || 'unknown',
          status: subscription?.status || 'active',
          planCode: subscription?.plan_id || planLimits?.plan_id || 'unknown',
          planName: await this.getPlanName(subscription?.plan_id || planLimits?.plan_id || 'unknown'),
          cancelAtPeriodEnd: subscription?.cancel_at_period_end || false,
          canceledAt: subscription?.canceled_at || null
        },
        payment: {
          lastPayment: paymentHistory?.payments[0] || null,
          history: paymentHistory?.payments || [],
          nextBillingDate: paymentHistory?.nextBillingDate || period.end,
          currentAmount: paymentHistory?.payments[0]?.amount_cents || 0,
          currency: paymentHistory?.payments[0]?.currency || 'BRL'
        },
        period,
        limits,
        dataQuality: {
          ...dataQuality,
          sources,
          corrections,
          lastUpdated: new Date().toISOString()
        }
      };

    } catch (error) {
      console.error('❌ Erro ao buscar dados completos de subscription:', error);
      throw error;
    }
  }

  /**
   * Busca dados da subscription
   */
  private async getSubscriptionData(userId: string): Promise<OperationResult<any>> {
    return supabaseClientManager.executeWithQualityInfo(
      async (client) => {
        const { data, error } = await client
          .from('subscriptions')
          .select('*')
          .eq('user_id', userId)
          .maybeSingle();
        
        if (error) throw error;
        return data;
      },
      async () => {
        return null;
      },
      ['Fetching subscription data']
    );
  }

  /**
   * Busca dados de plan_limits
   */
  private async getPlanLimitsData(userId: string): Promise<OperationResult<any>> {
    return supabaseClientManager.executeWithQualityInfo(
      async (client) => {
        const { data, error } = await client
          .from('plan_limits')
          .select(`
            *,
            plans!plan_limits_plan_id_fkey (
              id,
              name,
              code,
              price
            )
          `)
          .eq('user_id', userId)
          .single();
        
        if (error) throw error;
        return data;
      },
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
            plan_name: data.subscription?.plan_name,
            plan_id: data.subscription?.plan_id
          };
        }
        return data;
      },
      ['Fetching plan limits data with plan details']
    );
  }

  /**
   * Processa histórico de pagamentos
   */
  private processPaymentHistory(payments: any[]): PaymentHistoryData {
    const validPayments = payments.filter(p => p && p.payment_date);
    
    // Calcular estatísticas usando amount_cents
    const totalPaid = validPayments.reduce((sum, p) => sum + (p.amount_cents || 0), 0);
    const successfulPayments = validPayments.filter(p => p.status === 'succeeded');
    const successRate = validPayments.length > 0 ? (successfulPayments.length / validPayments.length) * 100 : 0;
    const averageAmount = validPayments.length > 0 ? totalPaid / validPayments.length : 0;
    
    // Calcular gasto mensal (últimos 30 dias)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentPayments = validPayments.filter(p => {
      const paymentDate = parseISO(p.payment_date);
      return paymentDate >= thirtyDaysAgo;
    });
    const monthlySpend = recentPayments.reduce((sum, p) => sum + (p.amount_cents || 0), 0);

    // Determinar período atual e próxima cobrança
    const lastPayment = validPayments[0];
    let currentPeriod = {
      start: new Date().toISOString(),
      end: addMonths(new Date(), 1).toISOString(),
      daysRemaining: 30,
      isActive: true
    };

    if (lastPayment && lastPayment.period_start && lastPayment.period_end) {
      const start = parseISO(lastPayment.period_start);
      const end = parseISO(lastPayment.period_end);
      const now = new Date();
      
      currentPeriod = {
        start: lastPayment.period_start,
        end: lastPayment.period_end,
        daysRemaining: Math.max(0, differenceInDays(end, now)),
        isActive: now <= end
      };
    }

    return {
      payments: validPayments,
      totalPaid,
      lastPaymentDate: lastPayment?.payment_date || null,
      nextBillingDate: currentPeriod.end,
      currentPeriod,
      statistics: {
        totalPayments: validPayments.length,
        averageAmount,
        successRate,
        monthlySpend
      }
    };
  }

  /**
   * Calcula período atual baseado em dados de pagamento e plan_limits
   * Regra: Se pagou hoje, o ciclo inicia hoje.
   */
  private calculateCurrentPeriod(paymentHistory: PaymentHistoryData | null, planLimits: any, subscription?: any): EnhancedSubscriptionData['period'] {
    let start: string;
    let end: string;

    // PRIORIDADE 1: subscription.current_period_end (mais confiável — atualizado pelo webhook do Stripe)
    // Inclui assinaturas canceladas que ainda estão dentro do período pago
    if (subscription?.current_period_end) {
      const subPeriodEnd = new Date(subscription.current_period_end);
      const now = new Date();
      
      // Usar o período da subscription se ainda não venceu OU se é mais recente que stripe_payments
      const stripePaymentEnd = paymentHistory?.currentPeriod?.end 
        ? new Date(paymentHistory.currentPeriod.end) 
        : null;
      
      if (subPeriodEnd > now || (stripePaymentEnd && subPeriodEnd > stripePaymentEnd)) {
        // Calcular start: usar stripe_payments se disponível, senão 30 dias antes do end
        if (paymentHistory?.lastPaymentDate) {
          start = paymentHistory.lastPaymentDate;
        } else {
          const startDate = new Date(subPeriodEnd);
          startDate.setDate(startDate.getDate() - 30);
          start = startDate.toISOString();
        }
        end = subscription.current_period_end;
        
        const startDate = parseISO(start);
        const endDate = parseISO(end);
        const totalDays = differenceInDays(endDate, startDate);
        const daysUsed = Math.max(0, differenceInDays(now, startDate));
        const daysRemaining = Math.max(0, differenceInDays(endDate, now));
        const progressPercentage = totalDays > 0 ? Math.round((daysUsed / totalDays) * 100) : 0;

        return { start, end, daysUsed, daysRemaining, totalDays, progressPercentage };
      }
    }

    // PRIORIDADE 2: último pagamento do Stripe
    if (paymentHistory && paymentHistory.lastPaymentDate) {
      const lastPaymentDate = parseISO(paymentHistory.lastPaymentDate);
      start = paymentHistory.lastPaymentDate;
      
      if (paymentHistory.currentPeriod && paymentHistory.currentPeriod.end) {
         end = paymentHistory.currentPeriod.end;
      } else {
         end = addMonths(lastPaymentDate, 1).toISOString();
      }
      
    } else if (planLimits && planLimits.current_period_start && planLimits.current_period_end) {
      // PRIORIDADE 3: plan_limits
      start = planLimits.current_period_start;
      end = planLimits.current_period_end;
    } else {
      // Fallback para período mensal atual
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      start = startOfMonth.toISOString();
      end = endOfMonth.toISOString();
    }

    const startDate = parseISO(start);
    const endDate = parseISO(end);
    const now = new Date();

    const totalDays = differenceInDays(endDate, startDate);
    const daysUsed = Math.max(0, differenceInDays(now, startDate));
    const daysRemaining = Math.max(0, differenceInDays(endDate, now));
    const progressPercentage = totalDays > 0 ? Math.round((daysUsed / totalDays) * 100) : 0;

    return {
      start,
      end,
      daysUsed,
      daysRemaining,
      totalDays,
      progressPercentage
    };
  }

  /**
   * Calcula limites de uso
   */
  private calculateLimits(planLimits: any): EnhancedSubscriptionData['limits'] {
    const appointmentsUsed = planLimits?.appointments_used || 0;
    const appointmentsLimit = planLimits?.appointments_limit || 100;
    const whatsappUsed = planLimits?.whatsapp_messages_used || 0;
    const whatsappLimit = planLimits?.whatsapp_messages_limit || 500;

    return {
      appointments: {
        used: appointmentsUsed,
        limit: appointmentsLimit,
        remaining: Math.max(0, appointmentsLimit - appointmentsUsed),
        percentage: appointmentsLimit > 0 ? Math.round((appointmentsUsed / appointmentsLimit) * 100) : 0
      },
      whatsapp: {
        used: whatsappUsed,
        limit: whatsappLimit,
        remaining: Math.max(0, whatsappLimit - whatsappUsed),
        percentage: whatsappLimit > 0 ? Math.round((whatsappUsed / whatsappLimit) * 100) : 0
      }
    };
  }

  /**
   * Avalia qualidade dos dados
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
   * Obtém nome do plano baseado no código ou busca na tabela plans
   */
  private async getPlanName(planId: string): Promise<string> {
    try {
      // Tentar buscar na tabela plans usando service role
      const result = await supabaseClientManager.executeWithFallback(
        async (client) => {
          const { data: plan, error } = await client
            .from('plans')
            .select('name, code')
            .eq('id', planId)
            .single();
          
          if (error) throw error;
          return plan.name || plan.code || 'Plano Desconhecido';
        },
        async () => {
          // Fallback para nomes padrão baseado em códigos conhecidos
          const planNames: Record<string, string> = {
            'b0473c65-ab8f-4acb-bb21-0573b1eaab3b': 'Plano Gratuito',
            'b4f04513-47e3-4d78-824a-4cd59019f2f6': 'Plano Start',
            '4db720f7-11e5-4187-9553-18c27dec3c9a': 'Plano Pro',
            'f74ba187-809e-468b-8c7a-57221ef17af9': 'Plano Super Plus'
          };
          
          return planNames[planId] || 'Plano Desconhecido';
        }
      );
      
      return result;
    } catch (error) {
      console.error('Erro ao buscar nome do plano:', error);
      return 'Plano Desconhecido';
    }
  }

  /**
   * Formata valor monetário
   */
  formatCurrency(amount: number, currency: string = 'BRL'): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: currency
    }).format(amount / 100); // Stripe usa centavos
  }

  /**
   * Formata data de pagamento
   */
  formatPaymentDate(dateString: string): string {
    return dateFormatterService.formatLongDate(dateString);
  }
}

// Instância singleton
export const stripePaymentDataService = new StripePaymentDataService();