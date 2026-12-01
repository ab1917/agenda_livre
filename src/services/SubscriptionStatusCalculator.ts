import { ProcessedSubscriptionData, SubscriptionStatusInfo } from '../utils/subscriptionDataProcessor';
import { parseISO, addMonths, addYears, isValid, differenceInDays } from 'date-fns';
import { dateFormatterService, BillingPeriod } from './DateFormatterService';

/**
 * Informações de renovação da assinatura
 */
export interface RenewalInfo {
  nextRenewal: string | null;
  renewalAmount: number;
  renewalType: 'automatic' | 'manual' | 'canceled';
  daysUntilRenewal: number;
  formattedNextRenewal: string;
  isNearRenewal: boolean;
}

/**
 * Dados brutos do Stripe para processamento
 */
export interface StripeSubscriptionData {
  id: string;
  status: string;
  current_period_start?: number | string;
  current_period_end?: number | string;
  cancel_at_period_end?: boolean;
  canceled_at?: number | string;
  trial_end?: number | string;
  trial_start?: number | string;
  plan?: {
    id: string;
    amount: number;
    currency: string;
    interval: 'month' | 'year';
  };
  items?: {
    data: Array<{
      price: {
        unit_amount: number;
        currency: string;
        recurring: {
          interval: 'month' | 'year';
        };
      };
    }>;
  };
}

/**
 * Calculadora de status e informações derivadas de assinatura
 */
export class SubscriptionStatusCalculator {
  
  /**
   * Calcula informações de status da assinatura com integração ao DateFormatterService
   */
  calculateStatus(subscription: ProcessedSubscriptionData): SubscriptionStatusInfo {
    const status = subscription.status;
    const isActive = subscription.isActive;
    const isCanceled = subscription.isCanceled;
    const cancelAtPeriodEnd = subscription.cancelAtPeriodEnd;
    
    // Usar DateFormatterService para cálculos de data mais precisos
    const daysRemaining = this.calculateDaysRemaining(subscription);
    const isNearBilling = dateFormatterService.isNearBillingDate(subscription.nextBillingDate);

    // Assinatura ativa
    if (status === 'active' && isActive && !isCanceled) {
      if (cancelAtPeriodEnd) {
        const cancelDate = dateFormatterService.formatBillingDateWithContext(subscription.nextBillingDate);
        return {
          displayStatus: 'Cancelamento Agendado',
          statusColor: 'yellow',
          statusIcon: 'AlertTriangle',
          description: `Sua assinatura será cancelada em ${cancelDate}`,
          actionRequired: false,
          actionMessage: 'Você pode reativar sua assinatura a qualquer momento antes do cancelamento'
        };
      }
      
      if (isNearBilling || daysRemaining <= 3) {
        const renewalDate = dateFormatterService.formatBillingDateWithContext(subscription.nextBillingDate);
        return {
          displayStatus: 'Renovação Próxima',
          statusColor: 'yellow',
          statusIcon: 'Clock',
          description: `Sua assinatura será renovada ${renewalDate}`,
          actionRequired: false,
          actionMessage: 'Verifique se seus dados de pagamento estão atualizados'
        };
      }
      
      const nextBilling = dateFormatterService.formatBillingDateWithContext(subscription.nextBillingDate);
      return {
        displayStatus: 'Ativa',
        statusColor: 'green',
        statusIcon: 'CheckCircle',
        description: `Sua assinatura está ativa. Próxima cobrança: ${nextBilling}`,
        actionRequired: false
      };
    }

    // Assinatura cancelada
    if (status === 'canceled' || isCanceled) {
      const canceledDate = subscription.canceledAt 
        ? dateFormatterService.formatSubscriptionDate(subscription.canceledAt)
        : 'data não disponível';
      
      return {
        displayStatus: 'Cancelada',
        statusColor: 'red',
        statusIcon: 'XCircle',
        description: `Sua assinatura foi cancelada em ${canceledDate}`,
        actionRequired: true,
        actionMessage: 'Reative sua assinatura para continuar usando os recursos premium'
      };
    }

    // Pagamento em atraso
    if (status === 'past_due') {
      return {
        displayStatus: 'Pagamento em Atraso',
        statusColor: 'red',
        statusIcon: 'AlertCircle',
        description: 'Há um problema com o pagamento da sua assinatura',
        actionRequired: true,
        actionMessage: 'Atualize seus dados de pagamento para reativar sua assinatura'
      };
    }

    // Período de teste
    if (status === 'trialing') {
      const trialEnd = dateFormatterService.formatBillingDateWithContext(subscription.nextBillingDate);
      return {
        displayStatus: 'Período de Teste',
        statusColor: 'blue',
        statusIcon: 'Clock',
        description: `Período de teste até ${trialEnd}`,
        actionRequired: daysRemaining <= 7,
        actionMessage: daysRemaining <= 7 
          ? 'Configure um método de pagamento antes do fim do período de teste'
          : undefined
      };
    }

    // Assinatura incompleta
    if (status === 'incomplete' || status === 'incomplete_expired') {
      return {
        displayStatus: 'Configuração Pendente',
        statusColor: 'yellow',
        statusIcon: 'AlertTriangle',
        description: 'Sua assinatura precisa ser configurada',
        actionRequired: true,
        actionMessage: 'Complete a configuração do pagamento para ativar sua assinatura'
      };
    }

    // Pagamento não realizado
    if (status === 'unpaid') {
      return {
        displayStatus: 'Pagamento Pendente',
        statusColor: 'red',
        statusIcon: 'CreditCard',
        description: 'Há um pagamento pendente para sua assinatura',
        actionRequired: true,
        actionMessage: 'Realize o pagamento para manter sua assinatura ativa'
      };
    }

    // Status desconhecido - fallback
    return {
      displayStatus: 'Status Desconhecido',
      statusColor: 'yellow',
      statusIcon: 'HelpCircle',
      description: 'Não foi possível determinar o status da assinatura',
      actionRequired: true,
      actionMessage: 'Entre em contato com o suporte para verificar sua assinatura'
    };
  }

  /**
   * Determina a próxima ação necessária
   */
  determineNextAction(subscription: ProcessedSubscriptionData): string | null {
    const status = subscription.status;
    const cancelAtPeriodEnd = subscription.cancelAtPeriodEnd;
    const daysRemaining = subscription.daysRemaining;

    if (status === 'canceled') {
      return 'Reativar assinatura';
    }

    if (status === 'past_due' || status === 'unpaid') {
      return 'Atualizar método de pagamento';
    }

    if (status === 'incomplete' || status === 'incomplete_expired') {
      return 'Completar configuração';
    }

    if (cancelAtPeriodEnd) {
      return 'Cancelar agendamento';
    }

    if (status === 'trialing' && daysRemaining <= 7) {
      return 'Configurar pagamento';
    }

    if (status === 'active' && daysRemaining <= 3) {
      return 'Verificar dados de pagamento';
    }

    return null;
  }

  /**
   * Calcula informações de renovação com formatação aprimorada
   */
  calculateRenewalInfo(subscription: ProcessedSubscriptionData, planPrice?: number): RenewalInfo {
    const status = subscription.status;
    const cancelAtPeriodEnd = subscription.cancelAtPeriodEnd;
    const nextBillingDate = subscription.nextBillingDate;
    const daysRemaining = this.calculateDaysRemaining(subscription);

    // Se cancelada ou com cancelamento agendado
    if (status === 'canceled' || cancelAtPeriodEnd) {
      return {
        nextRenewal: null,
        renewalAmount: 0,
        renewalType: 'canceled',
        daysUntilRenewal: 0,
        formattedNextRenewal: 'Cancelada',
        isNearRenewal: false
      };
    }

    // Se há data de próxima cobrança
    if (nextBillingDate) {
      const renewalType = this.determineRenewalType(status);
      const formattedDate = dateFormatterService.formatBillingDateWithContext(nextBillingDate);
      const isNear = dateFormatterService.isNearBillingDate(nextBillingDate);
      
      return {
        nextRenewal: nextBillingDate,
        renewalAmount: planPrice || 0,
        renewalType,
        daysUntilRenewal: daysRemaining,
        formattedNextRenewal: formattedDate,
        isNearRenewal: isNear
      };
    }

    // Fallback para planos gratuitos ou sem data de renovação
    return {
      nextRenewal: null,
      renewalAmount: 0,
      renewalType: 'manual',
      daysUntilRenewal: 0,
      formattedNextRenewal: 'Não disponível',
      isNearRenewal: false
    };
  }

  /**
   * Calcula urgência baseada no status e dias restantes
   */
  calculateUrgency(subscription: ProcessedSubscriptionData): 'low' | 'medium' | 'high' | 'critical' {
    const status = subscription.status;
    const daysRemaining = subscription.daysRemaining;
    const cancelAtPeriodEnd = subscription.cancelAtPeriodEnd;

    // Crítico - problemas que impedem o uso
    if (status === 'canceled' || status === 'past_due' || status === 'unpaid') {
      return 'critical';
    }

    // Alto - ação necessária em breve
    if (status === 'incomplete' || status === 'incomplete_expired') {
      return 'high';
    }

    if (cancelAtPeriodEnd && daysRemaining <= 7) {
      return 'high';
    }

    if (status === 'trialing' && daysRemaining <= 3) {
      return 'high';
    }

    // Médio - atenção necessária
    if (status === 'trialing' && daysRemaining <= 7) {
      return 'medium';
    }

    if (status === 'active' && daysRemaining <= 3) {
      return 'medium';
    }

    if (cancelAtPeriodEnd && daysRemaining <= 14) {
      return 'medium';
    }

    // Baixo - tudo funcionando normalmente
    return 'low';
  }

  /**
   * Gera recomendações baseadas no status
   */
  generateRecommendations(subscription: ProcessedSubscriptionData): string[] {
    const recommendations: string[] = [];
    const status = subscription.status;
    const daysRemaining = subscription.daysRemaining;
    const cancelAtPeriodEnd = subscription.cancelAtPeriodEnd;

    if (status === 'canceled') {
      recommendations.push('Considere reativar sua assinatura para acessar recursos premium');
      recommendations.push('Verifique se há promoções disponíveis para novos assinantes');
    }

    if (status === 'past_due' || status === 'unpaid') {
      recommendations.push('Atualize seu método de pagamento imediatamente');
      recommendations.push('Verifique se há problemas com seu cartão de crédito');
      recommendations.push('Entre em contato com seu banco se necessário');
    }

    if (status === 'trialing') {
      if (daysRemaining <= 7) {
        recommendations.push('Configure um método de pagamento antes do fim do período de teste');
        recommendations.push('Explore todos os recursos disponíveis durante o teste');
      }
    }

    if (cancelAtPeriodEnd) {
      recommendations.push('Você pode cancelar o agendamento de cancelamento a qualquer momento');
      recommendations.push('Considere os benefícios que você perderá após o cancelamento');
    }

    if (status === 'active' && daysRemaining <= 7) {
      recommendations.push('Verifique se seus dados de pagamento estão atualizados');
      recommendations.push('Considere fazer upgrade para um plano anual e economizar');
    }

    return recommendations;
  }

  /**
   * Processa dados brutos do Stripe para criar ProcessedSubscriptionData
   */
  processStripeSubscription(stripeData: StripeSubscriptionData): ProcessedSubscriptionData {
    const billingPeriod: BillingPeriod = this.extractBillingPeriod(stripeData);
    const currentPeriodEnd = this.extractCurrentPeriodEnd(stripeData);
    
    // Calcular período usando DateFormatterService
    const periodInfo = dateFormatterService.calculatePeriodFromStripeData(
      currentPeriodEnd || '',
      billingPeriod
    );

    const planId = this.extractPlanId(stripeData);

    return {
      id: stripeData.id,
      planCode: planId || 'unknown',
      planName: planId || 'Plano Desconhecido',
      status: this.normalizeStatus(stripeData.status),
      isActive: stripeData.status === 'active',
      isCanceled: stripeData.status === 'canceled',
      cancelAtPeriodEnd: stripeData.cancel_at_period_end || false,
      currentPeriodStart: periodInfo.start,
      currentPeriodEnd: periodInfo.end,
      nextBillingDate: currentPeriodEnd,
      daysRemaining: periodInfo.daysRemaining,
      canceledAt: this.extractCanceledAt(stripeData),
      dataQuality: 'high',
      corrections: []
    };
  }

  /**
   * Calcula dias restantes usando DateFormatterService
   */
  private calculateDaysRemaining(subscription: ProcessedSubscriptionData): number {
    if (subscription.nextBillingDate) {
      return dateFormatterService.calculateDaysUntilNextBilling(subscription.nextBillingDate);
    }
    
    if (subscription.currentPeriodEnd) {
      return dateFormatterService.calculateDaysUntilNextBilling(subscription.currentPeriodEnd);
    }
    
    return 0;
  }

  /**
   * Extrai período de cobrança dos dados do Stripe
   */
  private extractBillingPeriod(stripeData: StripeSubscriptionData): BillingPeriod {
    // Tentar extrair do plano
    if (stripeData.plan?.interval) {
      return stripeData.plan.interval === 'year' ? 'yearly' : 'monthly';
    }
    
    // Tentar extrair dos items
    if (stripeData.items?.data?.[0]?.price?.recurring?.interval) {
      const interval = stripeData.items.data[0].price.recurring.interval;
      return interval === 'year' ? 'yearly' : 'monthly';
    }
    
    // Fallback para mensal
    return 'monthly';
  }

  /**
   * Extrai data de fim do período atual
   */
  private extractCurrentPeriodEnd(stripeData: StripeSubscriptionData): string | null {
    if (stripeData.current_period_end) {
      // Se for timestamp, converter para ISO string
      if (typeof stripeData.current_period_end === 'number') {
        return new Date(stripeData.current_period_end * 1000).toISOString();
      }
      return stripeData.current_period_end;
    }
    return null;
  }

  /**
   * Extrai data de fim do trial
   */
  private extractTrialEnd(stripeData: StripeSubscriptionData): string | null {
    if (stripeData.trial_end) {
      if (typeof stripeData.trial_end === 'number') {
        return new Date(stripeData.trial_end * 1000).toISOString();
      }
      return stripeData.trial_end;
    }
    return null;
  }

  /**
   * Extrai data de cancelamento
   */
  private extractCanceledAt(stripeData: StripeSubscriptionData): string | null {
    if (stripeData.canceled_at) {
      if (typeof stripeData.canceled_at === 'number') {
        return new Date(stripeData.canceled_at * 1000).toISOString();
      }
      return stripeData.canceled_at;
    }
    return null;
  }

  /**
   * Extrai ID do plano
   */
  private extractPlanId(stripeData: StripeSubscriptionData): string | null {
    if (stripeData.plan?.id) {
      return stripeData.plan.id;
    }
    
    if (stripeData.items?.data?.[0]?.price) {
      return stripeData.items.data[0].price.toString();
    }
    
    return null;
  }

  /**
   * Extrai valor do plano
   */
  private extractPlanAmount(stripeData: StripeSubscriptionData): number {
    if (stripeData.plan?.amount) {
      return stripeData.plan.amount / 100; // Stripe usa centavos
    }
    
    if (stripeData.items?.data?.[0]?.price?.unit_amount) {
      return stripeData.items.data[0].price.unit_amount / 100;
    }
    
    return 0;
  }

  /**
   * Determina o tipo de renovação baseado no status
   */
  private determineRenewalType(status: string): RenewalInfo['renewalType'] {
    switch (status) {
      case 'active':
      case 'trialing':
        return 'automatic';
      
      case 'past_due':
      case 'unpaid':
      case 'incomplete':
      case 'incomplete_expired':
        return 'manual';
      
      case 'canceled':
        return 'canceled';
      
      default:
        return 'manual';
    }
  }

  /**
   * Calcula métricas para o dashboard
   */
  calculateDashboardMetrics(subscription: ProcessedSubscriptionData, planAmount?: number): {
    statusInfo: SubscriptionStatusInfo;
    renewalInfo: RenewalInfo;
    urgency: 'low' | 'medium' | 'high' | 'critical';
    recommendations: string[];
    periodInfo: {
      currentPeriod: string;
      daysRemaining: number;
      percentComplete: number;
    };
  } {
    const statusInfo = this.calculateStatus(subscription);
    const renewalInfo = this.calculateRenewalInfo(subscription, planAmount);
    const urgency = this.calculateUrgency(subscription);
    const recommendations = this.generateRecommendations(subscription);
    
    // Inferir período de cobrança baseado no plano
    const billingPeriod = this.inferBillingPeriod(subscription.planCode);
    const periodResult = dateFormatterService.calculatePeriodFromStripeData(
      subscription.currentPeriodEnd || '',
      billingPeriod
    );
    
    const percentComplete = Math.round(
      ((periodResult.daysInPeriod - periodResult.daysRemaining) / periodResult.daysInPeriod) * 100
    );

    return {
      statusInfo,
      renewalInfo,
      urgency,
      recommendations,
      periodInfo: {
        currentPeriod: dateFormatterService.formatStripeBillingPeriod(
          subscription.currentPeriodStart,
          subscription.currentPeriodEnd,
          billingPeriod
        ),
        daysRemaining: periodResult.daysRemaining,
        percentComplete: Math.max(0, Math.min(100, percentComplete))
      }
    };
  }

  /**
   * Verifica se os dados da assinatura precisam de correção
   */
  validateSubscriptionData(subscription: ProcessedSubscriptionData): {
    isValid: boolean;
    issues: string[];
    corrections: string[];
  } {
    const issues: string[] = [];
    const corrections: string[] = [];

    // Verificar datas
    if (!dateFormatterService.validateDate(subscription.currentPeriodEnd)) {
      issues.push('Data de fim do período inválida');
      corrections.push('Usando data de fallback baseada no período de cobrança');
    }

    if (!dateFormatterService.validateDate(subscription.currentPeriodStart)) {
      issues.push('Data de início do período inválida');
      corrections.push('Calculando data de início baseada na data de fim');
    }

    // Verificar consistência de status
    if (subscription.status === 'active' && subscription.isCanceled) {
      issues.push('Inconsistência entre status ativo e flag de cancelamento');
      corrections.push('Priorizando status do Stripe');
    }

    // Verificar dados de cobrança
    if (!subscription.nextBillingDate && subscription.status === 'active') {
      issues.push('Data de próxima cobrança ausente para assinatura ativa');
      corrections.push('Usando data de fim do período atual como próxima cobrança');
    }

    return {
      isValid: issues.length === 0,
      issues,
      corrections
    };
  }

  /**
   * Aplica correções automáticas aos dados da assinatura
   */
  correctSubscriptionData(subscription: ProcessedSubscriptionData): ProcessedSubscriptionData {
    const corrected = { ...subscription };
    const billingPeriod = this.inferBillingPeriod(subscription.planCode);

    // Corrigir datas inválidas
    if (!dateFormatterService.validateDate(corrected.currentPeriodEnd)) {
      const fallbackPeriod = dateFormatterService.calculatePeriodFromStripeData('', billingPeriod);
      corrected.currentPeriodEnd = fallbackPeriod.end;
      corrected.corrections.push('Corrigindo data de fim do período com fallback');
    }

    if (!dateFormatterService.validateDate(corrected.currentPeriodStart)) {
      const periodResult = dateFormatterService.calculatePeriodFromStripeData(
        corrected.currentPeriodEnd || '',
        billingPeriod
      );
      corrected.currentPeriodStart = periodResult.start;
      corrected.corrections.push('Corrigindo data de início do período');
    }

    // Corrigir próxima data de cobrança
    if (!corrected.nextBillingDate && corrected.status === 'active') {
      corrected.nextBillingDate = corrected.currentPeriodEnd;
      corrected.corrections.push('Corrigindo próxima data de cobrança');
    }

    // Recalcular dias restantes
    corrected.daysRemaining = this.calculateDaysRemaining(corrected);

    // Atualizar qualidade dos dados
    corrected.dataQuality = corrected.corrections.length > 0 ? 'medium' : 'high';

    return corrected;
  }

  /**
   * Formata dados da assinatura para exibição no dashboard
   */
  formatForDashboard(subscription: ProcessedSubscriptionData, planAmount?: number): {
    status: {
      text: string;
      color: string;
      icon: string;
    };
    billing: {
      nextDate: string;
      amount: string;
      period: string;
    };
    usage: {
      daysUsed: number;
      daysTotal: number;
      percentUsed: number;
    };
    alerts: Array<{
      type: 'info' | 'warning' | 'error';
      message: string;
    }>;
  } {
    const statusInfo = this.calculateStatus(subscription);
    const renewalInfo = this.calculateRenewalInfo(subscription, planAmount);
    const billingPeriod = this.inferBillingPeriod(subscription.planCode);
    
    const periodResult = dateFormatterService.calculatePeriodFromStripeData(
      subscription.currentPeriodEnd || '',
      billingPeriod
    );

    const alerts: Array<{ type: 'info' | 'warning' | 'error'; message: string }> = [];
    
    // Adicionar alertas baseados no status
    if (statusInfo.actionRequired) {
      alerts.push({
        type: 'error',
        message: statusInfo.actionMessage || 'Ação necessária'
      });
    }

    if (renewalInfo.isNearRenewal) {
      alerts.push({
        type: 'warning',
        message: `Renovação próxima: ${renewalInfo.formattedNextRenewal}`
      });
    }

    // Adicionar alertas de correções aplicadas
    if (subscription.corrections.length > 0) {
      alerts.push({
        type: 'info',
        message: `${subscription.corrections.length} correção(ões) aplicada(s) aos dados`
      });
    }

    return {
      status: {
        text: statusInfo.displayStatus,
        color: statusInfo.statusColor,
        icon: statusInfo.statusIcon
      },
      billing: {
        nextDate: renewalInfo.formattedNextRenewal,
        amount: renewalInfo.renewalAmount > 0 
          ? `R$ ${renewalInfo.renewalAmount.toFixed(2)}`
          : 'Gratuito',
        period: dateFormatterService.formatStripeBillingPeriod(
          subscription.currentPeriodStart,
          subscription.currentPeriodEnd,
          billingPeriod
        )
      },
      usage: {
        daysUsed: periodResult.daysInPeriod - periodResult.daysRemaining,
        daysTotal: periodResult.daysInPeriod,
        percentUsed: Math.round(
          ((periodResult.daysInPeriod - periodResult.daysRemaining) / periodResult.daysInPeriod) * 100
        )
      },
      alerts
    };
  }

  /**
   * Normaliza status do Stripe para os valores aceitos pela interface
   */
  private normalizeStatus(stripeStatus: string): ProcessedSubscriptionData['status'] {
    const validStatuses: ProcessedSubscriptionData['status'][] = [
      'active', 'canceled', 'past_due', 'trialing', 'incomplete', 'incomplete_expired', 'unpaid'
    ];
    
    if (validStatuses.includes(stripeStatus as any)) {
      return stripeStatus as ProcessedSubscriptionData['status'];
    }
    
    // Fallback para status desconhecidos
    return 'unpaid';
  }

  /**
   * Infere período de cobrança baseado no código do plano
   */
  private inferBillingPeriod(planCode: string): BillingPeriod {
    const lowerPlanCode = planCode.toLowerCase();
    
    if (lowerPlanCode.includes('year') || lowerPlanCode.includes('annual')) {
      return 'yearly';
    }
    
    return 'monthly';
  }
}

/**
 * Instância singleton do calculador de status
 */
export const subscriptionStatusCalculator = new SubscriptionStatusCalculator();