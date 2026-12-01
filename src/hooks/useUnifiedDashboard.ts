import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { unifiedDashboardService, UnifiedDashboardData } from '@/services/UnifiedDashboardService';

// Cache global para evitar múltiplas requisições simultâneas
const globalCache = new Map<string, {
  data: UnifiedDashboardData;
  timestamp: number;
  promise?: Promise<UnifiedDashboardData>;
}>();

const CACHE_DURATION = 2 * 60 * 1000; // 2 minutos
const DEBOUNCE_DELAY = 500; // 500ms
const AUTO_REFRESH_INTERVAL = 30 * 1000; // 30 segundos
const ERROR_RETRY_DELAY = 5 * 1000; // 5 segundos para primeiro retry
const MAX_RETRY_DELAY = 60 * 1000; // 60 segundos máximo entre retries

/**
 * Hook unificado para dados do dashboard - OTIMIZADO
 * Esta é a fonte única da verdade para todos os componentes do dashboard
 */
export const useUnifiedDashboard = () => {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [data, setData] = useState<UnifiedDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  
  // Refs para controle de debounce e cancelamento
  const debounceRef = useRef<NodeJS.Timeout>();
  const abortControllerRef = useRef<AbortController>();
  const retryTimeoutRef = useRef<NodeJS.Timeout>();
  const isAuthLoadingRef = useRef(isAuthLoading);
  
  // Manter ref atualizada
  useEffect(() => {
    isAuthLoadingRef.current = isAuthLoading;
  }, [isAuthLoading]);

  /**
   * Carrega os dados unificados do dashboard com cache e debounce
   */
  const loadData = useCallback(async (forceRefresh = false) => {
    // Se a autenticação ainda está carregando, manter em loading
    if (isAuthLoadingRef.current) {
      setIsLoading(true);
      return;
    }

    if (!user?.id) {
      // Se não tem usuário e não está carregando auth, então não há sessão
      setIsLoading(false);
      setError('Usuário não autenticado');
      return;
    }

    const cacheKey = `dashboard_${user.id}`;
    const now = Date.now();
    
    // Verificar cache primeiro (se não for refresh forçado)
    if (!forceRefresh) {
      const cached = globalCache.get(cacheKey);
      if (cached && (now - cached.timestamp) < CACHE_DURATION) {
        console.log('📋 Usando dados do cache');
        setData(cached.data);
        setLastUpdated(cached.data?.metadata?.lastUpdated ?? null);
        setIsLoading(false);
        setError(null);
        return;
      }
      
      // Se há uma requisição em andamento, aguardar ela
      if (cached?.promise) {
        console.log('⏳ Aguardando requisição em andamento...');
        try {
          const result = await cached.promise;
          setData(result);
          setLastUpdated(result?.metadata?.lastUpdated ?? null);
          setIsLoading(false);
          setError(null);
          return;
        } catch (err) {
          // Continuar com nova requisição se a anterior falhou
        }
      }
    }

    // Cancelar requisição anterior se existir
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      setIsLoading(true);
      setError(null);

      console.log('📊 Carregando dados unificados do dashboard...');
      
      // Criar promise e armazenar no cache
      const dataPromise = unifiedDashboardService.getDashboardData(user.id, forceRefresh);
      const existingCached = globalCache.get(cacheKey);
      globalCache.set(cacheKey, {
        data: existingCached?.data as any, // Manter dados antigos temporariamente
        timestamp: now,
        promise: dataPromise
      });
      
      const dashboardData = await dataPromise;
      
      // Verificar se não foi cancelado
      if (controller.signal.aborted) {
        return;
      }
      
      // Atualizar cache com dados novos
      globalCache.set(cacheKey, {
        data: dashboardData,
        timestamp: now,
        promise: undefined
      });
      
      setData(dashboardData);
      setLastUpdated(dashboardData?.metadata?.lastUpdated ?? null);
      setError(null); // Limpar erro em caso de sucesso
      setRetryCount(0); // Resetar contador de retries
      
      console.log('✅ Dados unificados carregados:', {
        fonte: dashboardData?.metadata?.dataSource,
        ciclo: `${dashboardData?.billingCycle?.daysUsed}/${dashboardData?.billingCycle?.totalDays} dias`,
        agendamentos: `${dashboardData?.usage?.appointments?.used}/${dashboardData?.usage?.appointments?.limit}`,
        whatsapp: `${dashboardData?.usage?.whatsappMessages?.used}/${dashboardData?.usage?.whatsappMessages?.limit}`,
        clientes: `${dashboardData?.usage?.clients?.total}/${dashboardData?.usage?.clients?.limit}`,
        servicos: `${dashboardData?.usage?.services?.total}/${dashboardData?.usage?.services?.limit}`,
        correções: dashboardData?.metadata?.corrections?.length ?? 0
      });

      // Log das correções aplicadas
      if ((dashboardData?.metadata?.corrections?.length ?? 0) > 0) {
        console.warn('⚠️ Correções aplicadas aos dados:', dashboardData?.metadata?.corrections);
      }

    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        console.log('🚫 Requisição cancelada');
        return;
      }
      
      // Ignorar erro se foi abortado mas não capturado como AbortError
      if (controller.signal.aborted) {
        return;
      }
      
      console.error('❌ Erro ao carregar dados unificados:', err);
      setError(err instanceof Error ? err.message : 'Erro desconhecido');
      
      // Remover promise com erro do cache
      const cached = globalCache.get(cacheKey);
      if (cached) {
        globalCache.set(cacheKey, {
          data: cached.data,
          timestamp: cached.timestamp,
          promise: undefined
        });
      }
      
      // Agendar retry automático com backoff exponencial
      const retryDelay = Math.min(ERROR_RETRY_DELAY * Math.pow(2, retryCount), MAX_RETRY_DELAY);
      console.log(`🔄 Agendando retry automático em ${retryDelay / 1000}s (tentativa ${retryCount + 1})`);
      
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
      }
      
      retryTimeoutRef.current = setTimeout(() => {
        setRetryCount(prev => prev + 1);
        loadData(true);
      }, retryDelay);
    } finally {
      // Só atualizar isLoading se este for o controller atual (não foi cancelado por um novo request)
      if (abortControllerRef.current === controller) {
        setIsLoading(false);
      }
    }
  }, [user?.id, isAuthLoading]);

  /**
   * Força atualização dos dados com debounce
   */
  const refreshData = useCallback(async () => {
    // Limpar debounce anterior
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    
    // Aplicar debounce para evitar múltiplas chamadas
    debounceRef.current = setTimeout(() => {
      loadData(true);
    }, DEBOUNCE_DELAY);
  }, [loadData]);

  /**
   * Carrega dados quando o usuário muda (com debounce)
   */
  useEffect(() => {
    // Se auth ainda está carregando, não fazer nada (o loadData já trata isso)
    if (isAuthLoading) return;

    if (!user?.id) {
      // Se terminou de carregar auth e não tem user, parar loading
      setIsLoading(false);
      return;
    }
    
    // Limpar debounce anterior
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    
    // Aplicar debounce
    debounceRef.current = setTimeout(() => {
      loadData();
    }, DEBOUNCE_DELAY);
    
    // Cleanup
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
      }
    };
  }, [user?.id, isAuthLoading, loadData]);

  /**
   * Auto-refresh mais inteligente - apenas se necessário
   */
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible' && user?.id) {
        const cacheKey = `dashboard_${user.id}`;
        const cached = globalCache.get(cacheKey);
        
        // Atualizar se:
        // 1. Não há dados em cache
        // 2. Dados estão muito antigos (mais de 2 minutos)
        // 3. Há erro nos dados atuais
        if (!cached || (Date.now() - cached.timestamp) > CACHE_DURATION || error) {
          console.log('🔄 Auto-refresh: atualizando dados do dashboard');
          loadData();
        }
      }
    }, AUTO_REFRESH_INTERVAL); // Verificar a cada 30 segundos

    return () => clearInterval(interval);
  }, [user?.id, loadData, error]);

  /**
   * Helpers para acessar dados específicos de forma consistente
   */
  
  // Informações do ciclo de cobrança
  const getBillingCycle = useCallback(() => {
    if (!data) return null;
    return data.billingCycle;
  }, [data]);

  // Métricas de agendamentos
  const getAppointmentMetrics = useCallback(() => {
    if (!data) return null;
    return data.usage.appointments;
  }, [data]);

  // Métricas de WhatsApp
  const getWhatsAppMetrics = useCallback(() => {
    if (!data) return null;
    return data.usage.whatsappMessages;
  }, [data]);

  // Métricas de clientes
  const getClientMetrics = useCallback(() => {
    if (!data) return null;
    return data.usage.clients;
  }, [data]);

  // Métricas de serviços
  const getServiceMetrics = useCallback(() => {
    if (!data) return null;
    return data.usage.services;
  }, [data]);

  // Informações financeiras
  const getFinancialInfo = useCallback(() => {
    if (!data) return null;
    return data.financial;
  }, [data]);

  // Informações da assinatura
  const getSubscriptionInfo = useCallback(() => {
    if (!data) return null;
    return data.subscription;
  }, [data]);

  // Atividades recentes
  const getRecentActivities = useCallback(() => {
    if (!data) return null;
    return data.activities;
  }, [data]);

  // Estatísticas mensais para gráficos
  const getMonthlyStats = useCallback(() => {
    if (!data) return null;
    return data.monthlyStats;
  }, [data]);

  // Metadados da qualidade dos dados
  const getDataQuality = useCallback(() => {
    if (!data) return null;
    return data?.metadata ?? null;
  }, [data]);

  /**
   * Utilitários para verificações comuns
   */
  
  // Verifica se está próximo do limite
  const isNearLimit = useCallback((type: 'appointments' | 'whatsapp' | 'clients' | 'services', threshold = 80) => {
    if (!data) return false;
    
    const usage = data.usage[type];
    return usage.percentage >= threshold;
  }, [data]);

  // Verifica se excedeu o limite
  const isOverLimit = useCallback((type: 'appointments' | 'whatsapp' | 'clients' | 'services') => {
    if (!data) return false;
    
    const usage = data.usage[type];
    return usage.percentage >= 100;
  }, [data]);

  // Obtém cor baseada na porcentagem de uso
  const getUsageColor = useCallback((percentage: number) => {
    if (percentage >= 90) return 'red';
    if (percentage >= 75) return 'yellow';
    if (percentage >= 50) return 'blue';
    return 'green';
  }, []);

  // Verifica se o ciclo está ativo
  const isCycleActive = useCallback(() => {
    if (!data) return false;
    return data.billingCycle.isActive;
  }, [data]);

  // Verifica se a assinatura está ativa
  const isSubscriptionActive = useCallback(() => {
    if (!data) return false;
    return data.subscription.isActive;
  }, [data]);

  // Obtém progresso do ciclo
  const getCycleProgress = useCallback(() => {
    if (!data) return 0;
    return data.billingCycle.progressPercentage;
  }, [data]);

  // Obtém dias restantes no ciclo
  const getDaysRemaining = useCallback(() => {
    if (!data) return 0;
    return data.billingCycle.daysRemaining;
  }, [data]);

  /**
   * Formatadores para exibição
   */
  
  // Formata moeda
  const formatCurrency = useCallback((amount: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(amount);
  }, []);

  // Formata porcentagem
  const formatPercentage = useCallback((value: number) => {
    return `${value.toFixed(1)}%`;
  }, []);

  // Formata data (usa UTC para evitar deslocamento de fuso)
  const formatDate = useCallback((dateString: string) => {
    const d = new Date(dateString);
    return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()).toLocaleDateString('pt-BR');
  }, []);

  return {
    // Dados principais
    data,
    isLoading,
    error,
    lastUpdated,
    
    // Ações
    refreshData,
    loadData,
    
    // Helpers para acessar dados específicos
    getBillingCycle,
    getAppointmentMetrics,
    getWhatsAppMetrics,
    getClientMetrics,
    getServiceMetrics,
    getFinancialInfo,
    getSubscriptionInfo,
    getRecentActivities,
    getMonthlyStats,
    getDataQuality,
    
    // Utilitários
    isNearLimit,
    isOverLimit,
    getUsageColor,
    isCycleActive,
    isSubscriptionActive,
    getCycleProgress,
    getDaysRemaining,
    
    // Formatadores
    formatCurrency,
    formatPercentage,
    formatDate,
    
    // Status
    hasData: !!data,
    isHighQuality: data?.metadata?.dataSource === 'unified',
    needsRefresh: data?.metadata?.cacheStatus === 'stale'
  };
};
