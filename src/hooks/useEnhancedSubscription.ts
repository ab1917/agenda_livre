import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { stripePaymentDataService, EnhancedSubscriptionData } from '@/services/StripePaymentDataService';

/**
 * Hook para gerenciar dados aprimorados de subscription
 * Integra dados do Stripe com informações de plano e limites
 */
export const useEnhancedSubscription = () => {
  const { user } = useAuth();
  const [subscriptionData, setSubscriptionData] = useState<EnhancedSubscriptionData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  /**
   * Carrega dados completos de subscription
   */
  const loadSubscriptionData = useCallback(async (forceRefresh = false) => {
    if (!user?.id) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      console.log('📊 Carregando dados aprimorados de subscription...');
      
      const enhancedData = await stripePaymentDataService.getEnhancedSubscriptionData(user.id);
      
      setSubscriptionData(enhancedData);
      setLastUpdated(enhancedData.dataQuality.lastUpdated);
      setRetryCount(0); // Reset retry count on success
      
      // Log das correções aplicadas
      if (enhancedData.dataQuality.corrections.length > 0) {
        console.warn('⚠️ Correções aplicadas aos dados de subscription:', enhancedData.dataQuality.corrections);
      }
      
      // Log das fontes de dados
      console.log('📊 Fontes de dados utilizadas:', enhancedData.dataQuality.sources);
      console.log('📊 Qualidade dos dados:', enhancedData.dataQuality.score);
      
      console.log('✅ Dados de subscription carregados:', {
        plano: enhancedData.subscription.planName,
        status: enhancedData.subscription.status,
        periodo: `${enhancedData.period.daysUsed}/${enhancedData.period.totalDays} dias`,
        pagamentos: enhancedData.payment.history.length,
        ultimoPagamento: enhancedData.payment.lastPayment?.paymentDate || 'Nenhum',
        qualidade: enhancedData.dataQuality.score
      });

    } catch (err) {
      console.error('❌ Erro ao carregar dados de subscription:', err);
      setError(err instanceof Error ? err.message : 'Erro desconhecido');
      setRetryCount(prev => prev + 1);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  /**
   * Força atualização dos dados
   */
  const refreshSubscription = useCallback(async () => {
    await loadSubscriptionData(true);
  }, [loadSubscriptionData]);

  /**
   * Retry automático em caso de erro
   */
  const retryLoad = useCallback(async () => {
    if (retryCount < 3) {
      console.log(`🔄 Tentativa ${retryCount + 1} de carregar dados de subscription...`);
      await loadSubscriptionData();
    }
  }, [loadSubscriptionData, retryCount]);

  /**
   * Carrega dados quando o usuário muda
   */
  useEffect(() => {
    loadSubscriptionData();
  }, [loadSubscriptionData]);

  /**
   * Auto-retry em caso de erro
   */
  useEffect(() => {
    if (error && retryCount < 3) {
      const timeoutId = setTimeout(() => {
        retryLoad();
      }, 2000 * retryCount); // Backoff exponencial

      return () => clearTimeout(timeoutId);
    }
  }, [error, retryCount, retryLoad]);

  /**
   * Helpers para acessar dados específicos
   */
  const getSubscriptionInfo = useCallback(() => {
    if (!subscriptionData) return null;
    
    return {
      id: subscriptionData.subscription.id,
      status: subscriptionData.subscription.status,
      planCode: subscriptionData.subscription.planCode,
      planName: subscriptionData.subscription.planName,
      cancelAtPeriodEnd: subscriptionData.subscription.cancelAtPeriodEnd,
      canceledAt: subscriptionData.subscription.canceledAt,
      isActive: subscriptionData.subscription.status === 'active'
    };
  }, [subscriptionData]);

  const getPaymentInfo = useCallback(() => {
    if (!subscriptionData) return null;
    
    return {
      lastPayment: subscriptionData.payment.lastPayment,
      history: subscriptionData.payment.history,
      nextBillingDate: subscriptionData.payment.nextBillingDate,
      currentAmount: subscriptionData.payment.currentAmount,
      currency: subscriptionData.payment.currency,
      hasPayments: subscriptionData.payment.history.length > 0,
      formattedAmount: stripePaymentDataService.formatCurrency(
        subscriptionData.payment.currentAmount,
        subscriptionData.payment.currency
      )
    };
  }, [subscriptionData]);

  const getPeriodInfo = useCallback(() => {
    if (!subscriptionData) return null;
    
    return {
      start: subscriptionData.period.start,
      end: subscriptionData.period.end,
      daysUsed: subscriptionData.period.daysUsed,
      daysRemaining: subscriptionData.period.daysRemaining,
      totalDays: subscriptionData.period.totalDays,
      progressPercentage: subscriptionData.period.progressPercentage,
      formattedStart: stripePaymentDataService.formatPaymentDate(subscriptionData.period.start),
      formattedEnd: stripePaymentDataService.formatPaymentDate(subscriptionData.period.end)
    };
  }, [subscriptionData]);

  const getLimitsInfo = useCallback(() => {
    if (!subscriptionData) return null;
    
    return {
      appointments: subscriptionData.limits.appointments,
      whatsapp: subscriptionData.limits.whatsapp,
      isNearLimit: (type: 'appointments' | 'whatsapp', threshold = 80) => {
        const limit = subscriptionData.limits[type];
        return limit.percentage >= threshold;
      },
      getUsageColor: (type: 'appointments' | 'whatsapp') => {
        const limit = subscriptionData.limits[type];
        if (limit.percentage >= 90) return 'red';
        if (limit.percentage >= 75) return 'yellow';
        if (limit.percentage >= 50) return 'blue';
        return 'green';
      }
    };
  }, [subscriptionData]);

  const getDataQuality = useCallback(() => {
    if (!subscriptionData) return null;
    
    return {
      score: subscriptionData.dataQuality.score,
      sources: subscriptionData.dataQuality.sources,
      corrections: subscriptionData.dataQuality.corrections,
      lastUpdated: subscriptionData.dataQuality.lastUpdated,
      isHighQuality: subscriptionData.dataQuality.score === 'high',
      hasCorrections: subscriptionData.dataQuality.corrections.length > 0
    };
  }, [subscriptionData]);

  /**
   * Verifica se deve mostrar alertas
   */
  const shouldShowAlert = useCallback((type: 'cancellation' | 'payment_failed' | 'limit_warning') => {
    if (!subscriptionData) return false;
    
    switch (type) {
      case 'cancellation':
        return subscriptionData.subscription.cancelAtPeriodEnd;
      
      case 'payment_failed':
        const lastPayment = subscriptionData.payment.lastPayment;
        return lastPayment && lastPayment.status === 'failed';
      
      case 'limit_warning':
        const { appointments, whatsapp } = subscriptionData.limits;
        return appointments.percentage >= 80 || whatsapp.percentage >= 80;
      
      default:
        return false;
    }
  }, [subscriptionData]);

  /**
   * Obtém recomendações baseadas nos dados
   */
  const getRecommendations = useCallback(() => {
    if (!subscriptionData) return [];
    
    const recommendations: string[] = [];
    
    // Recomendações baseadas no uso
    if (subscriptionData.limits.appointments.percentage >= 90) {
      recommendations.push('Considere fazer upgrade do plano - você está próximo do limite de agendamentos');
    }
    
    if (subscriptionData.limits.whatsapp.percentage >= 90) {
      recommendations.push('Considere fazer upgrade do plano - você está próximo do limite de mensagens WhatsApp');
    }
    
    // Recomendações baseadas no período
    if (subscriptionData.period.daysRemaining <= 3) {
      recommendations.push('Sua próxima cobrança será em breve - verifique seus dados de pagamento');
    }
    
    // Recomendações baseadas no histórico de pagamentos
    if (subscriptionData.payment.history.length === 0 && subscriptionData.subscription.planCode !== 'FREE') {
      recommendations.push('Configure um método de pagamento para evitar interrupções no serviço');
    }
    
    return recommendations;
  }, [subscriptionData]);

  /**
   * Verifica se precisa de ação do usuário
   */
  const needsUserAction = useCallback(() => {
    if (!subscriptionData) return false;
    
    // Verificar se há pagamento falhado
    const lastPayment = subscriptionData.payment.lastPayment;
    if (lastPayment && lastPayment.status === 'failed') {
      return true;
    }
    
    // Verificar se está cancelado mas ainda ativo
    if (subscriptionData.subscription.cancelAtPeriodEnd) {
      return true;
    }
    
    // Verificar se está próximo dos limites
    const { appointments, whatsapp } = subscriptionData.limits;
    if (appointments.percentage >= 95 || whatsapp.percentage >= 95) {
      return true;
    }
    
    return false;
  }, [subscriptionData]);

  return {
    // Dados principais
    subscriptionData,
    isLoading,
    error,
    lastUpdated,
    retryCount,
    
    // Ações
    refreshSubscription,
    retryLoad,
    
    // Helpers
    getSubscriptionInfo,
    getPaymentInfo,
    getPeriodInfo,
    getLimitsInfo,
    getDataQuality,
    getRecommendations,
    
    // Utilidades
    shouldShowAlert,
    needsUserAction,
    
    // Status
    hasData: !!subscriptionData,
    isHighQuality: subscriptionData?.dataQuality.score === 'high',
    hasPaymentHistory: subscriptionData?.payment.history.length > 0,
    canRetry: retryCount < 3
  };
};