import { ProcessedSubscriptionData } from './subscriptionDataProcessor';
import { parseISO, differenceInDays, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

/**
 * Informações derivadas da assinatura
 */
export interface DerivedSubscriptionInfo {
  // Informações de tempo
  timeRemaining: {
    days: number;
    weeks: number;
    months: number;
    formatted: string;
  };
  
  // Informações de uso
  usageInfo: {
    cycleProgress: number; // 0-100
    isNearLimit: boolean;
    limitWarnings: string[];
  };
  
  // Informações financeiras
  financialInfo: {
    nextChargeAmount: number;
    prorationAmount?: number;
    totalSaved?: number; // Para planos anuais
  };
  
  // Informações de período
  periodInfo: {
    isFirstPeriod: boolean;
    periodsCompleted: number;
    cycleType: 'monthly' | 'yearly';
  };
}

/**
 * Calcula informações derivadas da assinatura
 */
export function calculateDerivedInfo(
  subscription: ProcessedSubscriptionData,
  planPrice?: number,
  createdAt?: string
): DerivedSubscriptionInfo {
  const timeRemaining = calculateTimeRemaining(subscription);
  const usageInfo = calculateUsageInfo(subscription);
  const financialInfo = calculateFinancialInfo(subscription, planPrice);
  const periodInfo = calculatePeriodInfo(subscription, createdAt);

  return {
    timeRemaining,
    usageInfo,
    financialInfo,
    periodInfo
  };
}

/**
 * Calcula informações de tempo restante
 */
function calculateTimeRemaining(subscription: ProcessedSubscriptionData) {
  const days = subscription.daysRemaining;
  const weeks = Math.floor(days / 7);
  const months = Math.floor(days / 30);
  
  let formatted: string;
  if (days === 0) {
    formatted = 'Hoje';
  } else if (days === 1) {
    formatted = 'Amanhã';
  } else if (days <= 7) {
    formatted = `${days} dias`;
  } else if (days <= 30) {
    formatted = `${weeks} semana${weeks > 1 ? 's' : ''}`;
  } else {
    formatted = `${months} mês${months > 1 ? 'es' : ''}`;
  }

  return {
    days,
    weeks,
    months,
    formatted
  };
}

/**
 * Calcula informações de uso
 */
function calculateUsageInfo(subscription: ProcessedSubscriptionData) {
  const limits = subscription.limits;
  const warnings: string[] = [];
  let isNearLimit = false;
  let cycleProgress = 0;

  if (limits) {
    // Verificar limite de agendamentos
    const appointmentUsage = limits.appointmentsLimit > 0 
      ? (limits.appointmentsUsed / limits.appointmentsLimit) * 100 
      : 0;
    
    // Verificar limite de WhatsApp
    const whatsappUsage = limits.whatsappLimit > 0 
      ? (limits.whatsappUsed / limits.whatsappLimit) * 100 
      : 0;

    // Determinar progresso do ciclo (maior uso entre os recursos)
    cycleProgress = Math.max(appointmentUsage, whatsappUsage);

    // Verificar se está próximo do limite
    if (appointmentUsage >= 80) {
      isNearLimit = true;
      warnings.push(`Você usou ${limits.appointmentsUsed} de ${limits.appointmentsLimit} agendamentos (${Math.round(appointmentUsage)}%)`);
    }

    if (whatsappUsage >= 80) {
      isNearLimit = true;
      warnings.push(`Você usou ${limits.whatsappUsed} de ${limits.whatsappLimit} mensagens WhatsApp (${Math.round(whatsappUsage)}%)`);
    }

    // Avisos específicos
    if (limits.appointmentsRemaining <= 2 && limits.appointmentsLimit > 0) {
      warnings.push(`Apenas ${limits.appointmentsRemaining} agendamentos restantes neste período`);
    }

    if (limits.whatsappRemaining <= 10 && limits.whatsappLimit > 0) {
      warnings.push(`Apenas ${limits.whatsappRemaining} mensagens WhatsApp restantes neste período`);
    }
  } else {
    // Calcular progresso baseado no tempo se não há dados de uso
    try {
      const startDate = parseISO(subscription.currentPeriodStart);
      const endDate = parseISO(subscription.currentPeriodEnd);
      const now = new Date();
      
      const totalDays = differenceInDays(endDate, startDate);
      const elapsedDays = differenceInDays(now, startDate);
      
      cycleProgress = totalDays > 0 ? Math.max(0, Math.min(100, (elapsedDays / totalDays) * 100)) : 0;
    } catch {
      cycleProgress = 0;
    }
  }

  return {
    cycleProgress: Math.round(cycleProgress),
    isNearLimit,
    limitWarnings: warnings
  };
}

/**
 * Calcula informações financeiras
 */
function calculateFinancialInfo(subscription: ProcessedSubscriptionData, planPrice?: number) {
  const nextChargeAmount = planPrice || 0;
  let prorationAmount: number | undefined;
  let totalSaved: number | undefined;

  // Calcular economia para planos anuais
  if (subscription.planCode.includes('YEARLY') && planPrice) {
    const monthlyEquivalent = planPrice / 12;
    const yearlyDiscount = (monthlyEquivalent * 12) - planPrice;
    totalSaved = yearlyDiscount;
  }

  // TODO: Calcular proração se houver mudança de plano
  // Isso seria implementado quando houver lógica de upgrade/downgrade

  return {
    nextChargeAmount,
    prorationAmount,
    totalSaved
  };
}

/**
 * Calcula informações do período
 */
function calculatePeriodInfo(subscription: ProcessedSubscriptionData, createdAt?: string) {
  let isFirstPeriod = false;
  let periodsCompleted = 0;
  const cycleType: 'monthly' | 'yearly' = subscription.planCode.includes('YEARLY') ? 'yearly' : 'monthly';

  if (createdAt) {
    try {
      const creationDate = parseISO(createdAt);
      const currentPeriodStart = parseISO(subscription.currentPeriodStart);
      
      // Verificar se é o primeiro período
      const daysDifference = differenceInDays(currentPeriodStart, creationDate);
      isFirstPeriod = daysDifference <= 1; // Tolerância de 1 dia
      
      // Calcular períodos completados
      if (cycleType === 'yearly') {
        periodsCompleted = Math.floor(daysDifference / 365);
      } else {
        periodsCompleted = Math.floor(daysDifference / 30);
      }
    } catch {
      // Em caso de erro, assumir valores padrão
      isFirstPeriod = true;
      periodsCompleted = 0;
    }
  }

  return {
    isFirstPeriod,
    periodsCompleted,
    cycleType
  };
}

/**
 * Formata informações de uso para exibição
 */
export function formatUsageDisplay(limits?: ProcessedSubscriptionData['limits']): string[] {
  if (!limits) {
    return ['Informações de uso não disponíveis'];
  }

  const displays: string[] = [];

  if (limits.appointmentsLimit > 0) {
    displays.push(`Agendamentos: ${limits.appointmentsUsed}/${limits.appointmentsLimit}`);
  }

  if (limits.whatsappLimit > 0) {
    displays.push(`WhatsApp: ${limits.whatsappUsed}/${limits.whatsappLimit}`);
  }

  return displays.length > 0 ? displays : ['Uso ilimitado'];
}

/**
 * Calcula porcentagem de uso de um recurso
 */
export function calculateUsagePercentage(used: number, limit: number): number {
  if (limit <= 0) return 0;
  return Math.min(100, Math.round((used / limit) * 100));
}

/**
 * Determina cor do indicador de uso
 */
export function getUsageColor(percentage: number): 'green' | 'yellow' | 'red' {
  if (percentage >= 90) return 'red';
  if (percentage >= 70) return 'yellow';
  return 'green';
}

/**
 * Formata período de cobrança para exibição
 */
export function formatBillingPeriod(cycleType: 'monthly' | 'yearly'): string {
  return cycleType === 'yearly' ? 'Anual' : 'Mensal';
}

/**
 * Calcula dias até renovação com formatação amigável
 */
export function formatDaysUntilRenewal(days: number): string {
  if (days === 0) return 'Hoje';
  if (days === 1) return 'Amanhã';
  if (days <= 7) return `Em ${days} dias`;
  if (days <= 30) return `Em ${Math.ceil(days / 7)} semanas`;
  return `Em ${Math.ceil(days / 30)} meses`;
}