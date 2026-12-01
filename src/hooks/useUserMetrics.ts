import { useState, useEffect } from 'react';
import { UserMetrics, UserMetricsService } from '@/services/UserMetricsService';
import { useAuth } from '@/contexts/AuthContext';

export function useUserMetrics() {
  const [metrics, setMetrics] = useState<UserMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  const fetchMetrics = async () => {
    if (!user?.id) return;

    try {
      setLoading(true);
      setError(null);
      
      const userMetrics = await UserMetricsService.getUserMetrics(user.id);
      setMetrics(userMetrics);
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar métricas');
      console.error('Erro ao buscar métricas:', err);
    } finally {
      setLoading(false);
    }
  };

  const updateMetrics = async () => {
    if (!user?.id) return false;

    try {
      const success = await UserMetricsService.updateRealTimeMetrics(user.id);
      if (success) {
        // Recarregar métricas após atualização
        await fetchMetrics();
      }
      return success;
    } catch (err) {
      console.error('Erro ao atualizar métricas:', err);
      return false;
    }
  };

  const checkActiveCycle = async () => {
    if (!user?.id) return false;

    try {
      return await UserMetricsService.hasActiveCycle(user.id);
    } catch (err) {
      console.error('Erro ao verificar ciclo ativo:', err);
      return false;
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, [user?.id]);

  // Utilitários baseados nas métricas atuais
  const isNearAppointmentLimit = metrics 
    ? UserMetricsService.isNearLimit(metrics.usage.appointments.used, metrics.usage.appointments.limit)
    : false;

  const isNearWhatsAppLimit = metrics 
    ? UserMetricsService.isNearLimit(metrics.usage.whatsappMessages.used, metrics.usage.whatsappMessages.limit)
    : false;

  const isOverAppointmentLimit = metrics 
    ? UserMetricsService.isOverLimit(metrics.usage.appointments.used, metrics.usage.appointments.limit)
    : false;

  const isOverWhatsAppLimit = metrics 
    ? UserMetricsService.isOverLimit(metrics.usage.whatsappMessages.used, metrics.usage.whatsappMessages.limit)
    : false;

  const cycleStatus = metrics 
    ? UserMetricsService.getCycleStatus(metrics.billingCycle.start, metrics.billingCycle.end)
    : null;

  const formattedDates = metrics ? {
    cycleStart: UserMetricsService.formatDate(metrics.billingCycle.start),
    cycleEnd: UserMetricsService.formatDate(metrics.billingCycle.end),
    nextBilling: UserMetricsService.formatDate(metrics.billingCycle.nextBillingDate)
  } : null;

  return {
    // Dados principais
    metrics,
    loading,
    error,

    // Ações
    fetchMetrics,
    updateMetrics,
    checkActiveCycle,

    // Utilitários
    isNearAppointmentLimit,
    isNearWhatsAppLimit,
    isOverAppointmentLimit,
    isOverWhatsAppLimit,
    cycleStatus,
    formattedDates,

    // Estados derivados
    hasActiveSubscription: metrics?.subscription.status === 'active',
    hasActiveCycle: metrics?.billingCycle.isActive || false,
    daysRemaining: metrics?.billingCycle.daysRemaining || 0,
    
    // Percentuais de uso
    appointmentUsagePercentage: metrics?.usage.appointments.percentage || 0,
    whatsappUsagePercentage: metrics?.usage.whatsappMessages.percentage || 0,
    servicesUsagePercentage: metrics?.usage.services.percentage || 0,
    clientsUsagePercentage: metrics?.usage.clients.percentage || 0
  };
}