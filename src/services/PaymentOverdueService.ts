import { supabase } from '@/integrations/supabase/client';
import { differenceInDays, parseISO, addDays } from 'date-fns';

export interface OverdueStatus {
  isOverdue: boolean;
  daysPastDue: number;
  isBlocked: boolean;
  shouldShowWarning: boolean;
  nextBillingDate: string;
  gracePeriodEnd: string;
  planName: string;
  amount: number;
}

export class PaymentOverdueService {
  private static readonly GRACE_PERIOD_DAYS = 5;
  private static readonly WARNING_THRESHOLD_DAYS = 1;
  private static readonly DOWNGRADE_THRESHOLD_DAYS = 90;
  private static readonly FREE_PLAN_ID = 'b0473c65-ab8f-4acb-bb21-0573b1eaab3b';

  /**
   * Verifica o status de atraso de pagamento do usuário
   */
  static async checkOverdueStatus(userId: string): Promise<OverdueStatus | null> {
    try {
      // Buscar dados da assinatura e plan_limits
      const [subscriptionResult, planLimitsResult, stripePaymentResult] = await Promise.all([
        supabase
          .from('subscriptions')
          .select(`*, plans(code, name, price)`) // incluir dados do plano
          .eq('user_id', userId)
          .eq('status', 'active')
          .maybeSingle(),
        supabase
          .from('plan_limits')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from('stripe_payments')
          .select('*')
          .eq('user_id', userId)
          .order('payment_date', { ascending: false })
          .limit(1)
          .maybeSingle()
      ]);

      const subscription = subscriptionResult.data;
      const planLimits = planLimitsResult.data;
      const stripePayment = stripePaymentResult.data;

      // Se não há assinatura ativa, não há atraso
      if (!subscription) {
        return null;
      }

      // Determinar data de cobrança
      // Priorizar a data calculada com base no último pagamento se disponível
      let billingDate = subscription.current_period_end;
      
      // Se tiver pagamento recente, recalcular ciclo para garantir precisão
      if (stripePayment && stripePayment.payment_date) {
        const paymentDate = parseISO(stripePayment.payment_date);
        // Assumindo ciclo mensal por padrão para cálculo de atraso
        const nextBillingFromPayment = addDays(paymentDate, 30);
        
        // Se a data do pagamento + 30 dias for posterior ao que está na assinatura, usar ela
        if (!billingDate || nextBillingFromPayment > parseISO(billingDate)) {
           billingDate = nextBillingFromPayment.toISOString();
        }
      }
      
      // Fallback para plan_limits se ainda não tiver data
      if (!billingDate) {
        billingDate = planLimits?.current_period_end;
      }
      
      if (!billingDate) {
        return null;
      }

      const now = new Date();
      const nextBilling = parseISO(billingDate);
      const daysPastDue = Math.max(0, differenceInDays(now, nextBilling));
      
      const isOverdue = daysPastDue > 0;
      const isBlocked = daysPastDue > this.GRACE_PERIOD_DAYS;
      const shouldShowWarning = daysPastDue >= this.WARNING_THRESHOLD_DAYS;
      const gracePeriodEnd = addDays(nextBilling, this.GRACE_PERIOD_DAYS);

      const planName = (subscription?.plans?.name) || planLimits?.plan_name || subscription?.plan_name || 'Plano Atual';
      const amountCents = (
        typeof subscription?.plans?.price === 'number' ? Math.round(subscription.plans.price * 100) : stripePayment?.amount_cents
      );

      // Verificar Downgrade Automático (Regra de 90 dias)
      if (daysPastDue > this.DOWNGRADE_THRESHOLD_DAYS && planName.toLowerCase() !== 'gratuito' && planName.toLowerCase() !== 'free') {
        await this.enforceDowngrade(userId);
        // Retornar status atualizado após downgrade (opcional, mas bom para UI)
        return {
            isOverdue: false,
            daysPastDue: 0,
            isBlocked: false,
            shouldShowWarning: false,
            nextBillingDate: new Date().toISOString(),
            gracePeriodEnd: new Date().toISOString(),
            planName: 'Gratuito',
            amount: 0
        };
      }

      return {
        isOverdue,
        daysPastDue,
        isBlocked,
        shouldShowWarning,
        nextBillingDate: billingDate,
        gracePeriodEnd: gracePeriodEnd.toISOString(),
        planName,
        amount: typeof amountCents === 'number' ? amountCents : 0
      };

    } catch (error) {
      console.error('Erro ao verificar status de atraso:', error);
      return null;
    }
  }

  /**
   * Aplica o downgrade para o plano gratuito
   */
  private static async enforceDowngrade(userId: string): Promise<void> {
    console.log(`📉 Aplicando downgrade automático para usuário ${userId} por atraso > 90 dias`);
    try {
      // 1. Atualizar Professional
      await supabase
        .from('professionals')
        .update({ plan: 'free' })
        .eq('user_id', userId);

      // 2. Atualizar Subscription
      // Cancelar assinatura atual e mudar para plano free
      // Nota: Idealmente isso seria feito via Stripe, mas aqui estamos forçando no DB local
      await supabase
        .from('subscriptions')
        .update({ 
            plan_id: this.FREE_PLAN_ID,
            status: 'canceled', // Marcar como cancelada pois Free não é "active" no sentido de cobrança recorrente paga
            cancel_at_period_end: false
        })
        .eq('user_id', userId);
        
      // 3. Atualizar Plan Limits (Resetar para limites do Free)
      const now = new Date();
      const periodEnd = addDays(now, 30);
      
      await supabase
        .from('plan_limits')
        .update({
            plan_id: this.FREE_PLAN_ID,
            appointments_limit: 10, // Limite do Free
            appointments_used: 0,   // Resetar uso? Ou manter? Melhor resetar se é novo ciclo
            whatsapp_messages_limit: 0, // Sem whatsapp no free básico? Verificar config.
            whatsapp_messages_used: 0,
            current_period_start: now.toISOString(),
            current_period_end: periodEnd.toISOString()
        })
        .eq('user_id', userId);

      // 4. Log
      await this.logBlockedAccess(userId, 'automatic_downgrade_90_days');

    } catch (error) {
      console.error('Erro ao aplicar downgrade:', error);
    }
  }

  /**
   * Verifica se uma funcionalidade específica está bloqueada
   */
  static async isFeatureBlocked(userId: string, feature: string): Promise<boolean> {
    try {
      const overdueStatus = await this.checkOverdueStatus(userId);
      
      if (!overdueStatus) {
        return false;
      }

      // Se não está bloqueado por atraso, permitir acesso
      if (!overdueStatus.isBlocked) {
        return false;
      }

      // Funcionalidades bloqueadas quando há atraso > 5 dias
      const blockedFeatures = [
        'appointments',
        'whatsapp',
        'clients',
        'services',
        'premium_features'
      ];

      return blockedFeatures.includes(feature);

    } catch (error) {
      console.error('Erro ao verificar bloqueio de funcionalidade:', error);
      return false;
    }
  }

  /**
   * Obtém mensagem de bloqueio personalizada
   */
  static getBlockedMessage(feature: string, daysPastDue: number): string {
    const featureMessages = {
      appointments: 'Novos agendamentos estão bloqueados',
      whatsapp: 'Envio de mensagens WhatsApp está bloqueado',
      clients: 'Criação de novos clientes está bloqueada',
      services: 'Gerenciamento de serviços está bloqueado',
      premium_features: 'Funcionalidades premium estão bloqueadas'
    };

    const baseMessage = featureMessages[feature as keyof typeof featureMessages] || 'Esta funcionalidade está bloqueada';
    
    return `${baseMessage} devido ao atraso de ${daysPastDue} dias no pagamento. Regularize seu pagamento para reativar este serviço.`;
  }

  /**
   * Formata data para exibição
   */
  static formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  }

  /**
   * Formata valor monetário
   */
  static formatAmount(amount: number): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(amount / 100);
  }

  /**
   * Verifica se deve mostrar alerta de atraso
   */
  static async shouldShowOverdueAlert(userId: string): Promise<boolean> {
    try {
      const overdueStatus = await this.checkOverdueStatus(userId);
      return overdueStatus?.shouldShowWarning || false;
    } catch (error) {
      console.error('Erro ao verificar alerta de atraso:', error);
      return false;
    }
  }

  /**
   * Obtém dados para o alerta de atraso
   */
  static async getOverdueAlertData(userId: string): Promise<{
    daysOverdue: number;
    nextBillingDate: string;
    planName: string;
    amount: string;
  } | null> {
    try {
      const overdueStatus = await this.checkOverdueStatus(userId);
      
      if (!overdueStatus || !overdueStatus.shouldShowWarning) {
        return null;
      }

      return {
        daysOverdue: overdueStatus.daysPastDue,
        nextBillingDate: overdueStatus.nextBillingDate,
        planName: overdueStatus.planName,
        amount: this.formatAmount(overdueStatus.amount)
      };

    } catch (error) {
      console.error('Erro ao obter dados do alerta:', error);
      return null;
    }
  }

  /**
   * Registra tentativa de acesso bloqueado para auditoria
   */
  static async logBlockedAccess(userId: string, feature: string): Promise<void> {
    try {
      await supabase
        .from('payment_blocked_access_logs')
        .insert({
          user_id: userId,
          feature,
          attempted_at: new Date().toISOString(),
          metadata: {
            user_agent: navigator.userAgent,
            url: window.location.href
          }
        });
    } catch (error) {
      console.error('Erro ao registrar acesso bloqueado:', error);
    }
  }

  /**
   * Força verificação e atualização do status de bloqueio
   */
  static async refreshBlockStatus(userId: string): Promise<OverdueStatus | null> {
    try {
      // Limpar cache se existir
      // TODO: Implementar cache se necessário
      
      return await this.checkOverdueStatus(userId);
    } catch (error) {
      console.error('Erro ao atualizar status de bloqueio:', error);
      return null;
    }
  }
}
