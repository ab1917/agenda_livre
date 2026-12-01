import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { PaymentOverdueService, OverdueStatus } from '@/services/PaymentOverdueService';

export interface PaymentBlockStatus {
  isLoading: boolean;
  isBlocked: boolean;
  overdueStatus: OverdueStatus | null;
  error: string | null;
}

/**
 * Hook para gerenciar bloqueios por atraso de pagamento
 */
export const usePaymentBlock = () => {
  const { user } = useAuth();
  const { subscription } = useSubscription();
  const [blockStatus, setBlockStatus] = useState<PaymentBlockStatus>({
    isLoading: true,
    isBlocked: false,
    overdueStatus: null,
    error: null
  });

  /**
   * Verifica o status de bloqueio
   */
  const checkBlockStatus = useCallback(async () => {
    if (!user?.id) {
      setBlockStatus({
        isLoading: false,
        isBlocked: false,
        overdueStatus: null,
        error: null
      });
      return;
    }

    try {
      setBlockStatus(prev => ({ ...prev, isLoading: true, error: null }));
      
      const overdueStatus = await PaymentOverdueService.checkOverdueStatus(user.id);

      const enriched: OverdueStatus | null = overdueStatus ? {
        ...overdueStatus,
        planName: subscription?.plan_name || overdueStatus.planName,
        amount: typeof subscription?.price === 'number' ? Math.round(subscription.price * 100) : overdueStatus.amount
      } : null;

      setBlockStatus({
        isLoading: false,
        isBlocked: enriched?.isBlocked || false,
        overdueStatus: enriched,
        error: null
      });

    } catch (error) {
      console.error('Erro ao verificar status de bloqueio:', error);
      setBlockStatus({
        isLoading: false,
        isBlocked: false,
        overdueStatus: null,
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      });
    }
  }, [user?.id]);

  /**
   * Verifica se uma funcionalidade específica pode ser acessada
   */
  const canAccessFeature = useCallback(async (feature: string): Promise<boolean> => {
    if (!user?.id) return true; // Usuário não logado pode acessar funcionalidades básicas
    
    try {
      const isBlocked = await PaymentOverdueService.isFeatureBlocked(user.id, feature);
      
      // Registrar tentativa de acesso bloqueado
      if (isBlocked) {
        await PaymentOverdueService.logBlockedAccess(user.id, feature);
      }
      
      return !isBlocked;
    } catch (error) {
      console.error('Erro ao verificar acesso à funcionalidade:', error);
      return true; // Em caso de erro, permitir acesso
    }
  }, [user?.id]);

  /**
   * Obtém mensagem de bloqueio para uma funcionalidade
   */
  const getBlockedMessage = useCallback((feature: string): string | null => {
    if (!blockStatus.overdueStatus || !blockStatus.isBlocked) {
      return null;
    }

    return PaymentOverdueService.getBlockedMessage(feature, blockStatus.overdueStatus.daysPastDue);
  }, [blockStatus]);

  /**
   * Força atualização do status
   */
  const refreshStatus = useCallback(async () => {
    await checkBlockStatus();
  }, [checkBlockStatus]);

  // Verificar status inicial e quando o usuário mudar
  useEffect(() => {
    checkBlockStatus();
  }, [checkBlockStatus]);

  // Verificar periodicamente (a cada 5 minutos)
  useEffect(() => {
    const interval = setInterval(() => {
      checkBlockStatus();
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [checkBlockStatus]);

  return {
    ...blockStatus,
    canAccessFeature,
    getBlockedMessage,
    refreshStatus,
    // Helpers para verificações rápidas
    shouldShowAlert: blockStatus.overdueStatus?.shouldShowWarning || false,
    daysOverdue: blockStatus.overdueStatus?.daysPastDue || 0,
    gracePeriodRemaining: blockStatus.overdueStatus ? 
      Math.max(0, 5 - blockStatus.overdueStatus.daysPastDue) : 0
  };
};

/**
 * Hook simplificado para verificar se uma funcionalidade específica está bloqueada
 */
export const useFeatureBlock = (feature: string) => {
  const { canAccessFeature, isLoading, getBlockedMessage } = usePaymentBlock();
  const [canAccess, setCanAccess] = useState<boolean | null>(null);

  useEffect(() => {
    const checkAccess = async () => {
      if (isLoading) return;
      
      const hasAccess = await canAccessFeature(feature);
      setCanAccess(hasAccess);
    };

    checkAccess();
  }, [feature, canAccessFeature, isLoading]);

  return {
    canAccess,
    isLoading: isLoading || canAccess === null,
    isBlocked: canAccess === false,
    blockedMessage: getBlockedMessage(feature)
  };
};

export default usePaymentBlock;
