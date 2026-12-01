import { format, parseISO, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { subscriptionDataProcessor, ProcessedSubscriptionData } from './subscriptionDataProcessor';
import { dateFormatterService } from '@/services/DateFormatterService';
import { subscriptionStatusCalculator } from '@/services/SubscriptionStatusCalculator';
import { calculateDerivedInfo, DerivedSubscriptionInfo } from './subscriptionDerivedInfo';

/**
 * Interface para dados padronizados do ciclo de assinatura
 * @deprecated Use ProcessedSubscriptionData instead
 */
export interface SubscriptionCycleData {
  startDate: Date;
  endDate: Date;
  formattedStartDate: string;
  formattedEndDate: string;
  daysRemaining: number;
  isActive: boolean;
}

/**
 * Interface para dados completos processados de assinatura
 */
export interface EnhancedSubscriptionData {
  processed: ProcessedSubscriptionData;
  derived: DerivedSubscriptionInfo;
  status: ReturnType<typeof subscriptionStatusCalculator.calculateStatus>;
  renewal: ReturnType<typeof subscriptionStatusCalculator.calculateRenewalInfo>;
}

/**
 * Processa dados completos de assinatura com todas as informações derivadas
 * @param subscription - Dados brutos da assinatura
 * @param planLimits - Limites do plano (opcional)
 * @param planPrice - Preço do plano (opcional)
 * @param createdAt - Data de criação da assinatura (opcional)
 * @param userId - ID do usuário (opcional, para buscar dados do Stripe)
 * @returns Dados completos processados
 */
export async function processCompleteSubscriptionData(
  subscription: any,
  planLimits?: any,
  planPrice?: number,
  createdAt?: string,
  userId?: string
): Promise<EnhancedSubscriptionData> {
  // Processar dados básicos
  const processed = await subscriptionDataProcessor.processSubscriptionData(subscription, planLimits, userId);
  
  // Calcular informações derivadas
  const derived = calculateDerivedInfo(processed, planPrice, createdAt);
  
  // Calcular status
  const status = subscriptionStatusCalculator.calculateStatus(processed);
  
  // Calcular informações de renovação
  const renewal = subscriptionStatusCalculator.calculateRenewalInfo(processed, planPrice);
  
  return {
    processed,
    derived,
    status,
    renewal
  };
}

/**
 * Calcula dados padronizados do ciclo de assinatura
 * @deprecated Use processCompleteSubscriptionData instead
 * @param subscription - Dados da assinatura
 * @param planLimits - Limites do plano (opcional, para fallback)
 * @param userId - ID do usuário (opcional, para buscar dados do Stripe)
 * @returns Dados padronizados do ciclo
 */
export async function calculateSubscriptionCycle(
  subscription: any,
  planLimits?: any,
  userId?: string
): Promise<SubscriptionCycleData> {
  // Usar o novo processador para manter compatibilidade
  const processed = await subscriptionDataProcessor.processSubscriptionData(subscription, planLimits, userId);
  
  // Verificar se as datas são válidas antes de usar parseISO
  const startDate = processed.currentPeriodStart ? parseISO(processed.currentPeriodStart) : new Date();
  const endDate = processed.currentPeriodEnd ? parseISO(processed.currentPeriodEnd) : new Date();
  
  return {
    startDate,
    endDate,
    formattedStartDate: processed.currentPeriodStart ? dateFormatterService.formatLongDate(processed.currentPeriodStart) : 'Data não disponível',
    formattedEndDate: processed.currentPeriodEnd ? dateFormatterService.formatLongDate(processed.currentPeriodEnd) : 'Data não disponível',
    daysRemaining: processed.daysRemaining,
    isActive: processed.isActive
  };
}

/**
 * Formata uma data para exibição em português
 * @deprecated Use dateFormatterService.formatSubscriptionDate instead
 * @param dateString - String da data ISO
 * @returns Data formatada em português
 */
export function formatSubscriptionDate(dateString: string | null): string {
  return dateFormatterService.formatSubscriptionDate(dateString, 'next_month');
}

/**
 * Calcula dias restantes até o fim do período
 * @deprecated Use subscriptionDataProcessor.calculateDaysRemaining instead
 * @param endDateString - String da data de fim do período
 * @returns Número de dias restantes
 */
export function calculateDaysRemaining(endDateString: string | null): number {
  const processor = subscriptionDataProcessor;
  return processor.calculateDaysRemaining(endDateString || '');
}

// Re-export das novas utilidades para facilitar importação
export { subscriptionDataProcessor } from './subscriptionDataProcessor';
export { dateFormatterService } from '@/services/DateFormatterService';
export { subscriptionStatusCalculator } from '@/services/SubscriptionStatusCalculator';
export { calculateDerivedInfo, formatUsageDisplay, calculateUsagePercentage, getUsageColor } from './subscriptionDerivedInfo';
export { subscriptionValidator, strictSubscriptionValidator } from './subscriptionValidation';

// Re-export dos tipos
export type { ProcessedSubscriptionData, SubscriptionStatusInfo } from './subscriptionDataProcessor';
export type { DerivedSubscriptionInfo } from './subscriptionDerivedInfo';
export type { ValidationResult, ValidationConfig } from './subscriptionValidation';