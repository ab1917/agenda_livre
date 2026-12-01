import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { dashboardMetricsService, CycleDashboardMetrics } from '@/services/DashboardMetricsService';

/**
 * Hook para gerenciar métricas do dashboard baseadas no ciclo de plan_limits
 */
export const useDashboardMetrics = () => {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState<CycleDashboardMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  /**
   * Carrega as métricas do dashboard
   */
  const loadMetrics = useCallback(async (forceRefresh = false) => {
    if (!user?.id) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // Verificar se precisa atualizar
      if (!forceRefresh && lastUpdated && metrics) {
        const shouldRefresh = dashboardMetricsService.shouldRefreshMetrics(lastUpdated);
        if (!shouldRefresh) {
          setIsLoading(false);
          return;
        }
      }

      console.log('📊 Carregando métricas do dashboard baseadas em plan_limits...');
      const calculatedMetrics = await dashboardMetricsService.calculateCycleMetrics(user.id);
      
      if (calculatedMetrics) {
        setMetrics(calculatedMetrics);
        setLastUpdated(calculatedMetrics.dataQuality.lastUpdated);
        
        // Log das correções aplicadas
        if (calculatedMetrics.dataQuality.corrections.length > 0) {
          console.warn('⚠️ Correções aplicadas às métricas:', calculatedMetrics.dataQuality.corrections);
        }
        
        console.log('✅ Métricas carregadas:', {
          ciclo: `${calculatedMetrics.cycleInfo.daysUsed}/${calculatedMetrics.cycleInfo.totalDays} dias`,
          whatsapp: `${calculatedMetrics.whatsapp.totalMessages}/${calculatedMetrics.whatsapp.limit}`,
          agendamentos: `${calculatedMetrics.appointments.totalAppointments}/${calculatedMetrics.appointments.limit}`,
          clientes: calculatedMetrics.clients.totalClients,
          servicos: calculatedMetrics.services.totalServices
        });
      } else {
        setError('Não foi possível carregar as métricas do dashboard');
      }
    } catch (err) {
      console.error('Erro ao carregar métricas do dashboard:', err);
      setError('Erro ao carregar métricas do dashboard');
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, lastUpdated, metrics]);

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
  }, [user?.id]);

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
      totalDays: metrics.cycleInfo.totalDays
    };
  }, [metrics]);

  const getWhatsAppUsage = useCallback(() => {
    if (!metrics) return null;
    
    return {
      used: metrics.whatsapp.totalMessages,
      limit: metrics.whatsapp.limit,
      remaining: metrics.whatsapp.remaining,
      percentage: metrics.whatsapp.usagePercentage,
      confirmations: metrics.whatsapp.confirmationsSent
    };
  }, [metrics]);

  const getAppointmentUsage = useCallback(() => {
    if (!metrics) return null;
    
    return {
      used: metrics.appointments.totalAppointments,
      limit: metrics.appointments.limit,
      remaining: metrics.appointments.remaining,
      percentage: metrics.appointments.usagePercentage,
      uniqueClients: metrics.appointments.uniqueClients
    };
  }, [metrics]);

  const getServicesInfo = useCallback(() => {
    if (!metrics) return null;
    
    return {
      total: metrics.services.totalServices,
      active: metrics.services.activeServices,
      limit: metrics.services.limit,
      remaining: metrics.services.remaining
    };
  }, [metrics]);

  const getClientsInfo = useCallback(() => {
    if (!metrics) return null;
    
    return {
      total: metrics.clients.totalClients,
      newInCycle: metrics.clients.newClientsInCycle,
      returning: metrics.clients.returningClients,
      retentionRate: metrics.clients.clientRetentionRate
    };
  }, [metrics]);

  const getDataQuality = useCallback(() => {
    if (!metrics) return null;
    
    return {
      isValid: metrics.dataQuality.isValid,
      corrections: metrics.dataQuality.corrections,
      lastUpdated: metrics.dataQuality.lastUpdated
    };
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
    getDataQuality,
    
    // Status
    hasData: !!metrics,
    needsRefresh: lastUpdated ? dashboardMetricsService.shouldRefreshMetrics(lastUpdated) : true
  };
};