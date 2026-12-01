import { useState, useEffect } from 'react';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { differenceInDays, parseISO } from 'date-fns';

export interface PaymentStatus {
  isOverdue: boolean;
  daysOverdue: number;
  isBlocked: boolean;
  nextBillingDate: string | null;
  gracePeriodRemaining: number;
}

/**
 * Hook para verificar o status de pagamento e bloqueios
 * Regras:
 * - Atraso > 5 dias: Bloqueia novos agendamentos e mensagens
 * - Juros aplicados conforme Stripe
 */
export const usePaymentStatus = (): PaymentStatus => {
  const { subscription, planLimits, currentPlan } = useSubscription();
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>({
    isOverdue: false,
    daysOverdue: 0,
    isBlocked: false,
    nextBillingDate: null,
    gracePeriodRemaining: 0
  });

  useEffect(() => {
    const calculatePaymentStatus = () => {
      // Plano gratuito nunca está em atraso
      if (currentPlan === 'FREE') {
        setPaymentStatus({
          isOverdue: false,
          daysOverdue: 0,
          isBlocked: false,
          nextBillingDate: null,
          gracePeriodRemaining: 0
        });
        return;
      }

      // Verificar se há dados de cobrança
      const billingDate = subscription?.current_period_end || planLimits?.current_period_end;
      
      if (!billingDate) {
        setPaymentStatus({
          isOverdue: false,
          daysOverdue: 0,
          isBlocked: false,
          nextBillingDate: null,
          gracePeriodRemaining: 0
        });
        return;
      }

      const now = new Date();
      const nextBilling = parseISO(billingDate);
      const daysOverdue = Math.max(0, differenceInDays(now, nextBilling));
      
      // Período de carência: 5 dias
      const GRACE_PERIOD_DAYS = 5;
      const isOverdue = daysOverdue > 0;
      const isBlocked = daysOverdue > GRACE_PERIOD_DAYS;
      const gracePeriodRemaining = Math.max(0, GRACE_PERIOD_DAYS - daysOverdue);

      setPaymentStatus({
        isOverdue,
        daysOverdue,
        isBlocked,
        nextBillingDate: billingDate,
        gracePeriodRemaining
      });
    };

    calculatePaymentStatus();
  }, [subscription, planLimits, currentPlan]);

  return paymentStatus;
};

/**
 * Hook para verificar se uma ação específica está bloqueada
 */
export const useActionBlocked = (action: 'appointments' | 'whatsapp' | 'clients'): boolean => {
  const paymentStatus = usePaymentStatus();
  
  // Se não está bloqueado por pagamento, a ação é permitida
  if (!paymentStatus.isBlocked) {
    return false;
  }

  // Todas as ações principais são bloqueadas quando há atraso > 5 dias
  return true;
};

/**
 * Hook para obter mensagem de bloqueio personalizada
 */
export const useBlockedMessage = (action: 'appointments' | 'whatsapp' | 'clients'): string | null => {
  const paymentStatus = usePaymentStatus();
  const isBlocked = useActionBlocked(action);
  
  if (!isBlocked) {
    return null;
  }

  const actionMessages = {
    appointments: 'Novos agendamentos estão bloqueados devido ao atraso no pagamento.',
    whatsapp: 'Envio de mensagens WhatsApp está bloqueado devido ao atraso no pagamento.',
    clients: 'Criação de novos clientes está bloqueada devido ao atraso no pagamento.'
  };

  return `${actionMessages[action]} Regularize seu pagamento para reativar este serviço.`;
};

export default usePaymentStatus;