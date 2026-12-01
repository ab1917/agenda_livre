import { supabase } from '@/integrations/supabase/client';
import { addMonths, addYears, differenceInDays, parseISO } from 'date-fns';

/**
 * Interface para dados de pagamento do Stripe
 */
export interface StripePaymentData {
  id: string;
  userId: string;
  stripePaymentIntentId: string;
  stripeSubscriptionId?: string;
  stripeCustomerId?: string;
  amountCents: number;
  currency: string;
  status: 'succeeded' | 'failed' | 'pending' | 'canceled';
  planId?: string;
  planName: string;
  billingPeriod: 'monthly' | 'yearly';
  paymentDate: string;
  periodStart: string;
  periodEnd: string;
  nextBillingDate: string;
  stripeMetadata?: any;
  createdAt: string;
  updatedAt: string;
}

/**
 * Interface para informações de ciclo de cobrança
 */
export interface BillingCycleInfo {
  lastPaymentDate: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  nextBillingDate: string;
  daysUntilNextBilling: number;
  amountCents: number;
  planName: string;
  billingPeriod: 'monthly' | 'yearly';
  isActive: boolean;
}

/**
 * Serviço para gerenciar pagamentos do Stripe e ciclos de cobrança
 */
export class StripePaymentService {
  
  /**
   * Registra um pagamento do Stripe
   */
  async registerPayment(paymentData: {
    userId: string;
    stripePaymentIntentId: string;
    stripeSubscriptionId?: string;
    stripeCustomerId?: string;
    amountCents: number;
    currency?: string;
    status: string;
    planId?: string;
    planName: string;
    billingPeriod?: string;
    paymentDate: string;
    stripeMetadata?: any;
  }): Promise<{ success: boolean; paymentId?: string; error?: string }> {
    try {
      // Usar cliente normal (RLS deve permitir ou RPC deve ser security definer)
      const { data, error } = await supabase.rpc('register_stripe_payment', {
        p_user_id: paymentData.userId,
        p_stripe_payment_intent_id: paymentData.stripePaymentIntentId,
        p_stripe_subscription_id: paymentData.stripeSubscriptionId || null,
        p_stripe_customer_id: paymentData.stripeCustomerId || null,
        p_amount_cents: paymentData.amountCents,
        p_currency: paymentData.currency || 'brl',
        p_status: paymentData.status,
        p_plan_id: paymentData.planId || null,
        p_plan_name: paymentData.planName,
        p_billing_period: paymentData.billingPeriod || 'monthly',
        p_payment_date: paymentData.paymentDate,
        p_stripe_metadata: paymentData.stripeMetadata || {}
      });

      if (error) {
        console.error('Erro ao registrar pagamento do Stripe:', error);
        return { success: false, error: error.message };
      }

      console.log('✅ Pagamento do Stripe registrado com sucesso:', data);
      return { success: true, paymentId: data };
      
    } catch (error: any) {
      console.error('Erro ao registrar pagamento do Stripe:', error);
      return { success: false, error: 'Erro interno ao registrar pagamento' };
    }
  }

  /**
   * Obtém o último pagamento de um usuário
   */
  async getLastPayment(userId: string): Promise<BillingCycleInfo | null> {
    try {
      const result = await supabase.rpc('get_last_stripe_payment', {
        p_user_id: userId
      });
      const data = result.data;
      const error = result.error;

      if (error) {
        console.error('Erro ao buscar último pagamento:', error);
        return null;
      }

      if (!data || data.length === 0) {
        console.log('Nenhum pagamento encontrado para o usuário:', userId);
        return null;
      }

      const payment = data[0];
      
      return {
        lastPaymentDate: payment.payment_date,
        currentPeriodStart: payment.period_start,
        currentPeriodEnd: payment.period_end,
        nextBillingDate: payment.next_billing_date,
        daysUntilNextBilling: payment.days_until_next_billing || 0,
        amountCents: payment.amount_cents,
        planName: payment.plan_name,
        billingPeriod: payment.billing_period,
        isActive: payment.days_until_next_billing > 0
      };
      
    } catch (error) {
      console.error('Erro ao buscar último pagamento:', error);
      return null;
    }
  }

  /**
   * Obtém histórico de pagamentos de um usuário
   */
  async getPaymentHistory(userId: string, limit: number = 10): Promise<StripePaymentData[]> {
    try {
      const result = await supabase
        .from('stripe_payments')
        .select('*')
        .eq('user_id', userId)
        .order('payment_date', { ascending: false })
        .limit(limit);
      
      const data = result.data;
      const error = result.error;

      if (error) {
        console.error('Erro ao buscar histórico de pagamentos:', error);
        return [];
      }

      return (data || []).map(payment => ({
        id: payment.id,
        userId: payment.user_id,
        stripePaymentIntentId: payment.stripe_payment_intent_id,
        stripeSubscriptionId: payment.stripe_subscription_id,
        stripeCustomerId: payment.stripe_customer_id,
        amountCents: payment.amount_cents,
        currency: payment.currency,
        status: payment.status,
        planId: payment.plan_id,
        planName: payment.plan_name,
        billingPeriod: payment.billing_period,
        paymentDate: payment.payment_date,
        periodStart: payment.period_start,
        periodEnd: payment.period_end,
        nextBillingDate: payment.next_billing_date,
        stripeMetadata: payment.stripe_metadata,
        createdAt: payment.created_at,
        updatedAt: payment.updated_at
      }));
      
    } catch (error) {
      console.error('Erro ao buscar histórico de pagamentos:', error);
      return [];
    }
  }

  /**
   * Calcula próxima data de cobrança mantendo o mesmo dia do mês
   */
  calculateNextBillingDate(lastPaymentDate: string, billingPeriod: 'monthly' | 'yearly' = 'monthly'): string {
    const lastPayment = parseISO(lastPaymentDate);
    const now = new Date();
    const paymentDay = lastPayment.getDate();
    
    let nextBillingDate = new Date(lastPayment);
    
    // Avançar período a período até encontrar uma data futura
    while (nextBillingDate <= now) {
      if (billingPeriod === 'yearly') {
        nextBillingDate = addYears(nextBillingDate, 1);
      } else {
        nextBillingDate = addMonths(nextBillingDate, 1);
      }
      
      // Ajustar para o mesmo dia do mês (lidar com meses com diferentes números de dias)
      const targetMonth = nextBillingDate.getMonth();
      const targetYear = nextBillingDate.getFullYear();
      
      // Verificar se o dia existe no mês de destino
      const lastDayOfTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
      const adjustedDay = Math.min(paymentDay, lastDayOfTargetMonth);
      
      nextBillingDate = new Date(targetYear, targetMonth, adjustedDay);
    }
    
    return nextBillingDate.toISOString();
  }

  /**
   * Calcula dias até a próxima cobrança
   */
  calculateDaysUntilNextBilling(nextBillingDate: string): number {
    const nextBilling = parseISO(nextBillingDate);
    const now = new Date();
    return Math.max(0, differenceInDays(nextBilling, now));
  }

  /**
   * Verifica se um usuário tem pagamentos registrados
   */
  async hasPayments(userId: string): Promise<boolean> {
    try {
      const { count, error } = await supabase
        .from('stripe_payments')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('status', 'succeeded');

      if (error) {
        console.error('Erro ao verificar pagamentos:', error);
        return false;
      }

      return (count || 0) > 0;
      
    } catch (error) {
      console.error('Erro ao verificar pagamentos:', error);
      return false;
    }
  }

  /**
   * Atualiza plan_limits com base no último pagamento
   */
  async syncPlanLimitsWithPayments(userId: string): Promise<boolean> {
    try {
      const lastPayment = await this.getLastPayment(userId);
      
      if (!lastPayment) {
        console.log('Nenhum pagamento encontrado para sincronizar plan_limits');
        return false;
      }

      const { error } = await supabase
        .from('plan_limits')
        .update({
          current_period_start: lastPayment.currentPeriodStart,
          current_period_end: lastPayment.currentPeriodEnd,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId);

      if (error) {
        console.error('Erro ao sincronizar plan_limits:', error);
        return false;
      }

      console.log('✅ Plan_limits sincronizado com dados de pagamento');
      return true;
      
    } catch (error) {
      console.error('Erro ao sincronizar plan_limits:', error);
      return false;
    }
  }

  /**
   * Migra dados existentes da plan_limits para stripe_payments
   * Usado para popular a tabela inicialmente
   */
  async migratePlanLimitsToPayments(): Promise<{ success: boolean; migratedCount: number; error?: string }> {
    try {
      // Buscar todos os registros de plan_limits que não têm pagamentos correspondentes
      const { data: planLimitsData, error: planLimitsError } = await supabase
        .from('plan_limits')
        .select(`
          user_id,
          current_period_start,
          current_period_end,
          created_at,
          updated_at,
          plans!inner(name, price_monthly)
        `);

      if (planLimitsError) {
        return { success: false, migratedCount: 0, error: planLimitsError.message };
      }

      let migratedCount = 0;

      for (const planLimit of planLimitsData || []) {
        // Verificar se já existe pagamento para este usuário
        const hasExistingPayment = await this.hasPayments(planLimit.user_id);
        
        if (hasExistingPayment) {
          console.log(`Usuário ${planLimit.user_id} já tem pagamentos registrados, pulando...`);
          continue;
        }

        // Criar um registro de pagamento baseado nos dados da plan_limits
        const paymentDate = planLimit.current_period_start || planLimit.created_at;
        const planName = planLimit.plans?.name || 'Plano Desconhecido';
        const amountCents = (planLimit.plans?.price_monthly || 0) * 100;

        const result = await this.registerPayment({
          userId: planLimit.user_id,
          stripePaymentIntentId: `migrated_${planLimit.user_id}_${Date.now()}`,
          amountCents,
          currency: 'brl',
          status: 'succeeded',
          planName,
          billingPeriod: 'monthly',
          paymentDate,
          stripeMetadata: { migrated: true, source: 'plan_limits' }
        });

        if (result.success) {
          migratedCount++;
          console.log(`✅ Migrado pagamento para usuário ${planLimit.user_id}`);
        } else {
          console.error(`❌ Erro ao migrar usuário ${planLimit.user_id}:`, result.error);
        }
      }

      return { success: true, migratedCount };
      
    } catch (error) {
      console.error('Erro durante migração:', error);
      return { success: false, migratedCount: 0, error: 'Erro interno durante migração' };
    }
  }
}

/**
 * Instância singleton do serviço
 */
export const stripePaymentService = new StripePaymentService();