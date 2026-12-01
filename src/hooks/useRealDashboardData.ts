import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { realDataDashboardService, RealDashboardData } from '@/services/RealDataDashboardService';

/**
 * Hook para gerenciar dados reais do dashboard
 * Filtra automaticamente dados de teste e mostra apenas informações reais
 */
export const useRealDashboardData = () => {
  const { user } = useAuth();
  const [data, setData] = useState<RealDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  /**
   * Carrega os dados reais do dashboard
   */
  const loadData = useCallback(async (forceRefresh = false) => {
    if (!user?.id) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      console.log('📊 Carregando dados REAIS do dashboard...');
      
      // Limpar cache se forçar refresh
      if (forceRefresh) {
        realDataDashboardService.clearCache(user.id);
      }

      const realData = await realDataDashboardService.getRealDashboardData(user.id);
      
      setData(realData);
      setLastUpdated(realData.dataQuality.lastUpdated);
      
      console.log('✅ Dados reais carregados:', {
        agendamentosReais: realData.cycleMetrics.appointments.real,
        agendamentosTotal: realData.cycleMetrics.appointments.total,
        whatsappReais: realData.cycleMetrics.whatsapp.real,
        qualidade: `${realData.dataQuality.realDataPercentage.toFixed(1)}% dados reais`,
        dadosFiltrados: realData.dataQuality.testDataFiltered
      });

    } catch (err) {
      console.error('❌ Erro ao carregar dados reais:', err);
      setError(err instanceof Error ? err.message : 'Erro desconhecido');
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  /**
   * Força atualização dos dados
   */
  const refreshData = useCallback(async () => {
    await loadData(true);
  }, [loadData]);

  /**
   * Carrega dados quando o usuário muda
   */
  useEffect(() => {
    loadData();
  }, [loadData]);

  /**
   * Auto-refresh a cada 5 minutos se a página estiver ativa
   */
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadData();
      }
    }, 5 * 60 * 1000); // 5 minutos

    return () => clearInterval(interval);
  }, [loadData]);

  /**
   * Helpers para acessar dados específicos
   */
  const getCycleProgress = useCallback(() => {
    if (!data) return null;
    
    return {
      percentage: data.cycleInfo.progressPercentage,
      daysUsed: data.cycleInfo.daysUsed,
      daysRemaining: data.cycleInfo.daysRemaining,
      totalDays: data.cycleInfo.totalDays,
      startDate: data.cycleInfo.startDate,
      endDate: data.cycleInfo.endDate
    };
  }, [data]);

  const getRealAppointmentUsage = useCallback(() => {
    if (!data) return null;
    
    return {
      real: data.cycleMetrics.appointments.real,
      total: data.cycleMetrics.appointments.total,
      limit: data.cycleMetrics.appointments.limit,
      percentage: data.cycleMetrics.appointments.percentage,
      remaining: Math.max(0, data.cycleMetrics.appointments.limit - data.cycleMetrics.appointments.real)
    };
  }, [data]);

  const getRealWhatsAppUsage = useCallback(() => {
    if (!data) return null;
    
    return {
      real: data.cycleMetrics.whatsapp.real,
      total: data.cycleMetrics.whatsapp.total,
      limit: data.cycleMetrics.whatsapp.limit,
      percentage: data.cycleMetrics.whatsapp.percentage,
      remaining: Math.max(0, data.cycleMetrics.whatsapp.limit - data.cycleMetrics.whatsapp.real)
    };
  }, [data]);

  const getRealClientsInfo = useCallback(() => {
    if (!data) return null;
    
    return {
      real: data.cycleMetrics.clients.real,
      total: data.cycleMetrics.clients.total,
      limit: data.cycleMetrics.clients.limit,
      remaining: Math.max(0, data.cycleMetrics.clients.limit - data.cycleMetrics.clients.real)
    };
  }, [data]);

  const getRealServicesInfo = useCallback(() => {
    if (!data) return null;
    
    return {
      real: data.cycleMetrics.services.real,
      total: data.cycleMetrics.services.total,
      limit: data.cycleMetrics.services.limit,
      remaining: Math.max(0, data.cycleMetrics.services.limit - data.cycleMetrics.services.real)
    };
  }, [data]);

  const getMonthlyStats = useCallback(() => {
    if (!data) return null;
    
    return {
      revenue: data.monthlyStats.revenue,
      realAppointments: data.monthlyStats.realAppointments,
      realClients: data.monthlyStats.realClients,
      conversionRate: data.monthlyStats.conversionRate
    };
  }, [data]);

  const getChartData = useCallback(() => {
    if (!data) return null;
    
    return {
      monthlyRevenue: data.chartData.monthlyRevenue,
      monthlyRealAppointments: data.chartData.monthlyRealAppointments,
      monthlyTotalAppointments: data.chartData.monthlyTotalAppointments
    };
  }, [data]);

  const getDataQuality = useCallback(() => {
    if (!data) return null;
    
    return {
      totalAppointments: data.dataQuality.totalAppointments,
      realAppointments: data.dataQuality.realAppointments,
      testDataFiltered: data.dataQuality.testDataFiltered,
      realDataPercentage: data.dataQuality.realDataPercentage,
      lastUpdated: data.dataQuality.lastUpdated
    };
  }, [data]);

  /**
   * Verifica se deve mostrar alerta de limite (baseado em dados reais)
   */
  const shouldShowLimitAlert = useCallback((type: 'appointments' | 'whatsapp', threshold = 80) => {
    if (!data) return false;
    
    const usage = type === 'appointments' ? data.cycleMetrics.appointments : data.cycleMetrics.whatsapp;
    const realPercentage = usage.limit > 0 ? (usage.real / usage.limit) * 100 : 0;
    
    return realPercentage >= threshold;
  }, [data]);

  /**
   * Obtém cor baseada na porcentagem de uso real
   */
  const getUsageColor = useCallback((percentage: number) => {
    if (percentage >= 90) return 'red';
    if (percentage >= 75) return 'yellow';
    if (percentage >= 50) return 'blue';
    return 'green';
  }, []);

  /**
   * Verifica se os dados são de alta qualidade (>80% dados reais)
   */
  const isHighQuality = useCallback(() => {
    if (!data) return false;
    return data.dataQuality.realDataPercentage >= 80;
  }, [data]);

  return {
    // Dados principais
    data,
    isLoading,
    error,
    lastUpdated,
    
    // Ações
    refreshData,
    loadData,
    
    // Helpers específicos para dados reais
    getCycleProgress,
    getRealAppointmentUsage,
    getRealWhatsAppUsage,
    getRealClientsInfo,
    getRealServicesInfo,
    getMonthlyStats,
    getChartData,
    getDataQuality,
    
    // Utilidades
    shouldShowLimitAlert,
    getUsageColor,
    isHighQuality,
    
    // Status
    hasData: !!data,
    isRealDataOnly: true, // Sempre true para este hook
    dataQualityScore: data?.dataQuality.realDataPercentage || 0
  };
};