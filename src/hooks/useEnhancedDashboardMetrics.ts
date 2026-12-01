import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { enhancedDashboardMetricsService, EnhancedDashboardMetrics } from '@/services/EnhancedDashboardMetricsService';

/**
 * Hook para gerenciar métricas aprimoradas do dashboard
 * Usa service role key para acesso completo aos dados quando disponível
 */
export const useEnhancedDashboardMetrics = () => {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState<EnhancedDashboardMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  /**
   * Carrega as métricas aprimoradas
   */
  const loadMetrics = useCallback(async (forceRefresh = false) => {
    if (!user?.id) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      console.log('📊 Carregando métricas aprimoradas do dashboard...');
      
      // Invalidar cache se forçar refresh
      if (forceRefresh) {
        enhancedDashboardMetricsService.invalidateCache(user.id);
      }

      const calculatedMetrics = await enhancedDashboardMetricsService.calculateEnhancedMetrics(user.id);
      
      setMetrics(calculatedMetrics);
      setLastUpdated(calculatedMetrics.dataQuality.lastUpdated);
      
      // Log das correções aplicadas
      if (calculatedMetrics.dataQuality.corrections.length > 0) {
        console.warn('⚠️ Correções aplicadas às métricas:', calculatedMetrics.dataQuality.corrections);
      }
      
      // Log das fontes de dados
      console.log('📊 Fontes de dados utilizadas:', calculatedMetrics.dataQuality.sources);
      console.log('📊 Qualidade dos dados:', calculatedMetrics.dataQuality.score);
      
      console.log('✅ Métricas aprimoradas carregadas:', {
        ciclo: `${calculatedMetrics.cycleInfo.daysUsed}/${calculatedMetrics.cycleInfo.totalDays} dias`,
        whatsapp: `${calculatedMetrics.usage.whatsapp.used}/${calculatedMetrics.usage.whatsapp.limit}`,
        agendamentos: `${calculatedMetrics.usage.appointments.used}/${calculatedMetrics.usage.appointments.limit}`,
        clientes: calculatedMetrics.business.clients.total,
        servicos: calculatedMetrics.business.services.total,
        qualidade: calculatedMetrics.dataQuality.score
      });

    } catch (err) {
      console.error('❌ Erro ao carregar métricas aprimoradas:', err);
      setError(err instanceof Error ? err.message : 'Erro desconhecido');
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  /**
   * Força atualização das métricas
   */
  const refreshMetrics = useCallback(async () => {
    await loadMetrics(true);
  }, [loadMetrics]);

  /**
   * Carrega métricas quando o usuário muda
   */
  useEffect(() => {
    loadMetrics();
  }, [loadMetrics]);

  /**
   * Auto-refresh a cada 5 minutos se a página estiver ativa
   */
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadMetrics();
      }
    }, 5 * 60 * 1000); // 5 minutos

    return () => clearInterval(interval);
  }, [loadMetrics]);

  /**
   * Helpers para acessar dados específicos
   */
  const getCycleProgress = useCallback(() => {
    if (!metrics) return null;
    
    return {
      percentage: metrics.cycleInfo.progressPercentage,
      daysUsed: metrics.cycleInfo.daysUsed,
      daysRemaining: metrics.cycleInfo.daysRemaining,
      totalDays: metrics.cycleInfo.totalDays,
      startDate: metrics.cycleInfo.startDate,
      endDate: metrics.cycleInfo.endDate
    };
  }, [metrics]);

  const getWhatsAppUsage = useCallback(() => {
    if (!metrics) return null;
    
    return {
      used: metrics.usage.whatsapp.used,
      limit: metrics.usage.whatsapp.limit,
      remaining: metrics.usage.whatsapp.remaining,
      percentage: metrics.usage.whatsapp.percentage,
      confirmations: metrics.usage.whatsapp.confirmations,
      dailyAverage: metrics.usage.whatsapp.dailyAverage,
      trend: metrics.usage.whatsapp.trend
    };
  }, [metrics]);

  const getAppointmentUsage = useCallback(() => {
    if (!metrics) return null;
    
    return {
      used: metrics.usage.appointments.used,
      limit: metrics.usage.appointments.limit,
      remaining: metrics.usage.appointments.remaining,
      percentage: metrics.usage.appointments.percentage,
      dailyAverage: metrics.usage.appointments.dailyAverage,
      trend: metrics.usage.appointments.trend
    };
  }, [metrics]);

  const getServicesInfo = useCallback(() => {
    if (!metrics) return null;
    
    return {
      total: metrics.business.services.total,
      active: metrics.business.services.active,
      limit: metrics.business.services.limit,
      remaining: metrics.business.services.remaining
    };
  }, [metrics]);

  const getClientsInfo = useCallback(() => {
    if (!metrics) return null;
    
    return {
      total: metrics.business.clients.total,
      newInCycle: metrics.business.clients.newInCycle,
      returning: metrics.business.clients.returning,
      retentionRate: metrics.business.clients.retentionRate
    };
  }, [metrics]);

  const getFinancialInfo = useCallback(() => {
    if (!metrics) return null;
    
    return {
      currentPlanValue: metrics.financial.currentPlanValue,
      nextBillingDate: metrics.financial.nextBillingDate,
      billingStatus: metrics.financial.billingStatus,
      hasPaymentHistory: metrics.financial.paymentHistory.length > 0
    };
  }, [metrics]);

  const getDataQuality = useCallback(() => {
    if (!metrics) return null;
    
    return {
      score: metrics.dataQuality.score,
      sources: metrics.dataQuality.sources,
      corrections: metrics.dataQuality.corrections,
      lastUpdated: metrics.dataQuality.lastUpdated,
      cacheStatus: metrics.dataQuality.cacheStatus
    };
  }, [metrics]);

  /**
   * Verifica se deve mostrar alerta de limite
   */
  const shouldShowLimitAlert = useCallback((type: 'appointments' | 'whatsapp', threshold = 80) => {
    if (!metrics) return false;
    
    const usage = type === 'appointments' ? metrics.usage.appointments : metrics.usage.whatsapp;
    return usage.percentage >= threshold;
  }, [metrics]);

  /**
   * Obtém cor baseada na porcentagem de uso
   */
  const getUsageColor = useCallback((percentage: number) => {
    if (percentage >= 90) return 'red';
    if (percentage >= 75) return 'yellow';
    if (percentage >= 50) return 'blue';
    return 'green';
  }, []);

  /**
   * Verifica se precisa de refresh baseado na qualidade dos dados
   */
  const needsRefresh = useCallback(() => {
    if (!metrics) return true;
    
    const { score, cacheStatus } = metrics.dataQuality;
    
    // Refresh se qualidade baixa ou cache expirado
    return score === 'low' || cacheStatus === 'expired';
  }, [metrics]);

  return {
    // Dados principais
    metrics,
    isLoading,
    error,
    lastUpdated,
    
    // Ações
    refreshMetrics,
    loadMetrics,
    
    // Helpers
    getCycleProgress,
    getWhatsAppUsage,
    getAppointmentUsage,
    getServicesInfo,
    getClientsInfo,
    getFinancialInfo,
    getDataQuality,
    
    // Utilidades
    shouldShowLimitAlert,
    getUsageColor,
    needsRefresh,
    
    // Status
    hasData: !!metrics,
    isHighQuality: metrics?.dataQuality.score === 'high',
    isCacheStale: metrics?.dataQuality.cacheStatus === 'stale'
  };
};