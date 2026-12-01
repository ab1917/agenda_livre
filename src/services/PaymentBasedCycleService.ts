import { supabase } from '@/integrations/supabase/client';
import { differenceInDays, addDays, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export interface PaymentBasedCycle {
  userId: string;
  lastPayment: {
    date: string;
    amount: number;
    planName: string;
    status: string;
  };
  currentCycle: {
    start: string;
    end: string;
    daysElapsed: number;
    daysRemaining: number;
    totalDays: number;
    progress: number;
    isActive: boolean;
  };
  nextBilling: {
    date: string;
    amount: number;
    daysUntil: number;
    isOverdue: boolean;
    daysOverdue: number;
  };
  subscription: {
    status: string;
    planId: string;
    isActive: boolean;
  };
}

/**
 * Serviço que calcula ciclos de cobrança SEMPRE baseado no último pagamento
 * Esta é a fonte da verdade para todos os cálculos de vencimento
 */
export class PaymentBasedCycleService {
  private static readonly CYCLE_DURATION_DAYS = 30;

  /**
   * Obtém informações completas do ciclo baseado no último pagamento
   */
  static async getUserCycleFromLastPayment(userId: string): Promise<PaymentBasedCycle | null> {
    try {
      // 1. FONTE DA VERDADE: Buscar último pagamento
      const { data: lastPayment, error: paymentError } = await supabase
        .from('stripe_payments')
        .select('*')
        .eq('user_id', userId)
        .order('payment_date', { ascending: false })
        .limit(1)
        .single();

      if (paymentError && paymentError.code !== 'PGRST116') {
        console.error('Erro ao buscar último pagamento:', paymentError);
        return null;
      }

      // Se não há pagamento, não há ciclo
      if (!lastPayment) {
        return null;
      }

      // 2. Calcular ciclo baseado no último pagamento
      const paymentDate = new Date(lastPayment.payment_date);
      const cycleStart = new Date(paymentDate);
      const cycleEnd = addDays(cycleStart, this.CYCLE_DURATION_DAYS);

      const now = new Date();
      const daysElapsed = Math.max(0, differenceInDays(now, cycleStart));
      const daysRemaining = Math.max(0, differenceInDays(cycleEnd, now));
      const totalDays = this.CYCLE_DURATION_DAYS;
      const progress = Math.min(100, (daysElapsed / totalDays) * 100);
      const isActive = now >= cycleStart && now <= cycleEnd;

      // 3. Calcular próxima cobrança
      const nextBillingDate = cycleEnd;
      const daysUntilBilling = differenceInDays(nextBillingDate, now);
      const isOverdue = daysUntilBilling < 0;
      const daysOverdue = Math.abs(Math.min(0, daysUntilBilling));

      // 4. Buscar dados da assinatura
      const { data: subscription } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', userId)
        .single();

      return {
        userId,
        lastPayment: {
          date: lastPayment.payment_date,
          amount: lastPayment.amount_cents / 100,
          planName: lastPayment.plan_name || 'Plano Atual',
          status: lastPayment.status
        },
        currentCycle: {
          start: cycleStart.toISOString(),
          end: cycleEnd.toISOString(),
          daysElapsed,
          daysRemaining,
          totalDays,
          progress,
          isActive
        },
        nextBilling: {
          date: nextBillingDate.toISOString(),
          amount: lastPayment.amount_cents / 100,
          daysUntil: daysUntilBilling,
          isOverdue,
          daysOverdue
        },
        subscription: {
          status: subscription?.status || 'unknown',
          planId: subscription?.plan_id || '',
          isActive: subscription?.status === 'active'
        }
      };

    } catch (error) {
      console.error('Erro ao calcular ciclo baseado no pagamento:', error);
      return null;
    }
  }

  /**
   * Sincroniza plan_limits e subscription com dados do último pagamento
   */
  static async syncCycleWithLastPayment(userId: string): Promise<boolean> {
    try {
      const cycleData = await this.getUserCycleFromLastPayment(userId);
      
      if (!cycleData) {
        return false;
      }

      // Atualizar plan_limits
      const { data: planLimits } = await supabase
        .from('plan_limits')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (planLimits) {
        const { error: planUpdateError } = await supabase
          .from('plan_limits')
          .update({
            current_period_start: cycleData.currentCycle.start,
            current_period_end: cycleData.currentCycle.end,
            updated_at: new Date().toISOString()
          })
          .eq('id', planLimits.id);

        if (planUpdateError) {
          console.error('Erro ao atualizar plan_limits:', planUpdateError);
          return false;
        }
      }

      // Atualizar subscription
      const { data: subscription } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (subscription) {
        const { error: subUpdateError } = await supabase
          .from('subscriptions')
          .update({
            current_period_start: cycleData.currentCycle.start,
            current_period_end: cycleData.currentCycle.end,
            updated_at: new Date().toISOString()
          })
          .eq('id', subscription.id);

        if (subUpdateError) {
          console.error('Erro ao atualizar subscription:', subUpdateError);
          return false;
        }
      }

      return true;

    } catch (error) {
      console.error('Erro ao sincronizar ciclo:', error);
      return false;
    }
  }

  /**
   * Obtém informações formatadas para exibição no card
   */
  static async getFormattedCycleInfo(userId: string): Promise<{
    nextBillingFormatted: string;
    daysRemaining: number;
    amount: string;
    planName: string;
    isOverdue: boolean;
    status: 'active' | 'overdue' | 'blocked';
  } | null> {
    try {
      const cycleData = await this.getUserCycleFromLastPayment(userId);
      
      if (!cycleData) {
        return null;
      }

      // Determinar status
      let status: 'active' | 'overdue' | 'blocked' = 'active';
      if (cycleData.nextBilling.isOverdue) {
        status = cycleData.nextBilling.daysOverdue > 5 ? 'blocked' : 'overdue';
      }

      return {
        nextBillingFormatted: format(new Date(cycleData.nextBilling.date), 'dd/MM/yyyy', { locale: ptBR }),
        daysRemaining: cycleData.currentCycle.daysRemaining,
        amount: new Intl.NumberFormat('pt-BR', {
          style: 'currency',
          currency: 'BRL'
        }).format(cycleData.nextBilling.amount),
        planName: cycleData.lastPayment.planName,
        isOverdue: cycleData.nextBilling.isOverdue,
        status
      };

    } catch (error) {
      console.error('Erro ao formatar informações do ciclo:', error);
      return null;
    }
  }

  /**
   * Verifica se o usuário está em atraso baseado no último pagamento
   */
  static async isUserOverdue(userId: string): Promise<{
    isOverdue: boolean;
    daysOverdue: number;
    isBlocked: boolean;
  }> {
    try {
      const cycleData = await this.getUserCycleFromLastPayment(userId);
      
      if (!cycleData) {
        return { isOverdue: false, daysOverdue: 0, isBlocked: false };
      }

      return {
        isOverdue: cycleData.nextBilling.isOverdue,
        daysOverdue: cycleData.nextBilling.daysOverdue,
        isBlocked: cycleData.nextBilling.daysOverdue > 5
      };

    } catch (error) {
      console.error('Erro ao verificar atraso:', error);
      return { isOverdue: false, daysOverdue: 0, isBlocked: false };
    }
  }

  /**
   * Obtém estatísticas de uso no ciclo atual
   */
  static async getCurrentCycleUsage(userId: string): Promise<{
    appointments: { used: number; limit: number };
    whatsapp: { used: number; limit: number };
  } | null> {
    try {
      const cycleData = await this.getUserCycleFromLastPayment(userId);
      
      if (!cycleData) {
        return null;
      }

      // Buscar plan_limits para obter limites e contadores
      const { data: planLimits } = await supabase
        .from('plan_limits')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (!planLimits) {
        return null;
      }

      return {
        appointments: {
          used: planLimits.appointments_used || 0,
          limit: planLimits.appointments_limit || 0
        },
        whatsapp: {
          used: planLimits.whatsapp_messages_used || 0,
          limit: planLimits.whatsapp_messages_limit || 0
        }
      };

    } catch (error) {
      console.error('Erro ao obter uso do ciclo:', error);
      return null;
    }
  }

  /**
   * Força sincronização de todos os usuários com pagamentos
   */
  static async syncAllUsersWithLastPayment(): Promise<{
    processed: number;
    corrected: number;
    errors: number;
  }> {
    try {
      // Buscar todos os usuários com pagamentos
      const { data: allPayments } = await supabase
        .from('stripe_payments')
        .select('user_id')
        .order('payment_date', { ascending: false });

      if (!allPayments) {
        return { processed: 0, corrected: 0, errors: 0 };
      }

      const uniqueUserIds = [...new Set(allPayments.map(p => p.user_id))];
      
      let processed = 0;
      let corrected = 0;
      let errors = 0;

      for (const userId of uniqueUserIds) {
        try {
          const success = await this.syncCycleWithLastPayment(userId);
          processed++;
          
          if (success) {
            corrected++;
          }
        } catch (error) {
          errors++;
        }
      }

      return { processed, corrected, errors };

    } catch (error) {
      console.error('Erro ao sincronizar todos os usuários:', error);
      return { processed: 0, corrected: 0, errors: 0 };
    }
  }
}