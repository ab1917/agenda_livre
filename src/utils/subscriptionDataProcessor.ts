import { format, parseISO, differenceInDays, addMonths, addYears, isValid } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { stripePaymentService } from '@/services/StripePaymentService';

/**
 * Interface para dados processados de assinatura
 */
export interface ProcessedSubscriptionData {
  // Dados básicos
  id: string;
  planCode: string;
  planName: string;
  status: 'active' | 'canceled' | 'past_due' | 'trialing' | 'incomplete' | 'incomplete_expired' | 'unpaid';
  
  // Datas processadas
  currentPeriodStart: string;
  currentPeriodEnd: string;
  nextBillingDate: string | null;
  canceledAt: string | null;
  
  // Informações calculadas
  daysRemaining: number;
  isActive: boolean;
  isCanceled: boolean;
  cancelAtPeriodEnd: boolean;
  
  // Limites e uso (opcional)
  limits?: {
    appointmentsLimit: number;
    appointmentsUsed: number;
    appointmentsRemaining: number;
    whatsappLimit: number;
    whatsappUsed: number;
    whatsappRemaining: number;
  };
  
  // Metadados de qualidade
  dataQuality: 'high' | 'medium' | 'low';
  corrections: string[];
}

/**
 * Interface para informações de status da assinatura
 */
export interface SubscriptionStatusInfo {
  displayStatus: string;
  statusColor: 'green' | 'red' | 'yellow' | 'blue';
  statusIcon: string;
  description: string;
  actionRequired: boolean;
  actionMessage?: string;
}

/**
 * Classe principal para processamento de dados de assinatura
 */
export class SubscriptionDataProcessor {
  private corrections: string[] = [];

  /**
   * Processa dados brutos de assinatura e retorna dados padronizados
   * ATUALIZADO: Agora usa dados da tabela stripe_payments para maior precisão
   */
  async processSubscriptionData(rawData: any, planLimits?: any, userId?: string): Promise<ProcessedSubscriptionData> {
    this.corrections = [];
    
    if (!rawData) {
      return this.createFreeSubscriptionData(planLimits);
    }

    // NOVO: Tentar usar dados da tabela stripe_payments primeiro
    let periodDates = await this.calculatePeriodFromStripePayments(userId, rawData, planLimits);
    
    // Fallback para dados da plan_limits se não houver pagamentos registrados
    if (!periodDates) {
      periodDates = this.calculatePeriodFromPlanLimits(rawData, planLimits);
    }
    
    // Processar limites se disponíveis
    const limits = this.processLimitsData(planLimits);

    const processedData: ProcessedSubscriptionData = {
      id: rawData.id || 'unknown',
      planCode: rawData.plan_code || rawData.plan_id || 'FREE',
      planName: rawData.plan_name || 'Plano Desconhecido',
      status: this.normalizeStatus(rawData.status),
      
      currentPeriodStart: periodDates.start,
      currentPeriodEnd: periodDates.end,
      nextBillingDate: this.calculateNextBillingDate(rawData, periodDates.end),
      canceledAt: rawData.canceled_at || null,
      
      daysRemaining: this.calculateDaysRemaining(periodDates.end),
      isActive: this.isSubscriptionActive(rawData.status, periodDates.end),
      isCanceled: rawData.status === 'canceled',
      cancelAtPeriodEnd: rawData.cancel_at_period_end || false,
      
      limits,
      
      dataQuality: this.assessDataQuality(rawData, planLimits),
      corrections: [...this.corrections]
    };

    return processedData;
  }

  /**
   * Calcula período usando plan_limits como fonte primária
   * CORREÇÃO: A data de cobrança é sempre baseada na data do pagamento anterior
   * Se o pagamento anterior foi dia 01/08, a próxima cobrança será dia 01/09
   */
  calculatePeriodFromPlanLimits(subscriptionData: any, planLimits?: any): { start: string; end: string } {
    console.log('🔍 DEBUG calculatePeriodFromPlanLimits - Entrada:');
    console.log('subscriptionData:', subscriptionData);
    console.log('planLimits:', planLimits);
    
    // 1. Priorizar dados da tabela plan_limits (mais confiáveis)
    if (planLimits && planLimits.current_period_start && planLimits.current_period_end) {
      console.log('🔍 Validando datas da plan_limits:');
      console.log('current_period_start:', planLimits.current_period_start);
      console.log('current_period_end:', planLimits.current_period_end);
      
      const startValidation = this.validateDate(planLimits.current_period_start);
      const endValidation = this.validateDate(planLimits.current_period_end);
      
      console.log('startValidation:', startValidation);
      console.log('endValidation:', endValidation);
      console.log('isEpochIssue start:', this.isEpochIssue(startValidation.date));
      console.log('isEpochIssue end:', this.isEpochIssue(endValidation.date));
      
      if (startValidation.isValid && endValidation.isValid && 
          !this.isEpochIssue(startValidation.date) && !this.isEpochIssue(endValidation.date)) {
        
        console.log('✅ Usando datas válidas da plan_limits');
        this.corrections.push('Usando datas da tabela plan_limits (fonte primária)');
        return {
          start: planLimits.current_period_start,
          end: planLimits.current_period_end
        };
      } else {
        console.log('❌ Datas da plan_limits inválidas ou com problema de epoch');
        this.corrections.push('Datas da plan_limits inválidas, aplicando correções');
      }
    } else {
      console.log('❌ plan_limits não disponível ou sem datas');
    }
    
    // 2. Fallback para dados da subscription (geralmente null)
    if (subscriptionData.current_period_start && subscriptionData.current_period_end) {
      const startValidation = this.validateDate(subscriptionData.current_period_start);
      const endValidation = this.validateDate(subscriptionData.current_period_end);
      
      if (startValidation.isValid && endValidation.isValid && 
          !this.isEpochIssue(startValidation.date) && !this.isEpochIssue(endValidation.date)) {
        
        this.corrections.push('Usando datas da subscription (fallback)');
        return {
          start: subscriptionData.current_period_start,
          end: subscriptionData.current_period_end
        };
      }
    }
    
    // 3. CORREÇÃO: Buscar data do último pagamento para calcular próximo ciclo
    const lastPaymentDate = this.getLastPaymentDate(subscriptionData, planLimits);
    if (lastPaymentDate) {
      const nextBillingDate = this.calculateNextBillingFromLastPayment(lastPaymentDate);
      const currentPeriodStart = addMonths(nextBillingDate, -1);
      
      this.corrections.push('Calculando período baseado na data do último pagamento (ciclo correto)');
      return {
        start: currentPeriodStart.toISOString(),
        end: nextBillingDate.toISOString()
      };
    }
    
    // 4. Usar data de criação da plan_limits como base (data de adesão real)
    if (planLimits && planLimits.created_at) {
      const createdValidation = this.validateDate(planLimits.created_at);
      
      if (createdValidation.isValid && !this.isEpochIssue(createdValidation.date)) {
        const createdDate = createdValidation.date;
        const nextBillingDate = this.calculateNextBillingFromLastPayment(createdDate);
        const currentPeriodStart = addMonths(nextBillingDate, -1);
        
        this.corrections.push('Calculando período baseado na data de criação da plan_limits (data de adesão)');
        return {
          start: currentPeriodStart.toISOString(),
          end: nextBillingDate.toISOString()
        };
      }
    }
    
    // 5. Usar data de criação da subscription como base
    if (subscriptionData.created_at) {
      const createdValidation = this.validateDate(subscriptionData.created_at);
      
      if (createdValidation.isValid && !this.isEpochIssue(createdValidation.date)) {
        const createdDate = createdValidation.date;
        const nextBillingDate = this.calculateNextBillingFromLastPayment(createdDate);
        const currentPeriodStart = addMonths(nextBillingDate, -1);
        
        this.corrections.push('Calculando período baseado na data de criação da subscription');
        return {
          start: currentPeriodStart.toISOString(),
          end: nextBillingDate.toISOString()
        };
      }
    }
    
    // 6. Fallback final - período atual baseado na data atual
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    
    this.corrections.push('Usando período baseado no mês atual (fallback final)');
    return {
      start: startOfMonth.toISOString(),
      end: endOfMonth.toISOString()
    };
  }

  /**
   * Valida e corrige datas problemáticas
   */
  validateAndCorrectDates(data: any): any {
    const correctedData = { ...data };
    
    // Verificar current_period_end
    if (correctedData.current_period_end) {
      const endDate = this.validateDate(correctedData.current_period_end);
      if (!endDate.isValid) {
        this.corrections.push(`Data de fim do período inválida: ${correctedData.current_period_end}`);
        correctedData.current_period_end = this.generateFallbackDate('current_period').toISOString();
      } else if (this.isEpochIssue(endDate.date)) {
        this.corrections.push('Corrigido problema de epoch time (1969) na data de fim do período');
        correctedData.current_period_end = this.generateFallbackDate('current_period').toISOString();
      }
    }

    // Verificar current_period_start
    if (correctedData.current_period_start) {
      const startDate = this.validateDate(correctedData.current_period_start);
      if (!startDate.isValid || this.isEpochIssue(startDate.date)) {
        this.corrections.push('Corrigida data de início do período');
        // Será calculada baseada na data de fim
        correctedData.current_period_start = null;
      }
    }

    return correctedData;
  }

  /**
   * Calcula datas do período baseado na data de fim e tipo de cobrança
   */
  calculatePeriodDates(endDateString: string, billingPeriod: 'monthly' | 'yearly'): { start: string; end: string } {
    let endDate: Date;
    
    try {
      endDate = parseISO(endDateString);
      if (!isValid(endDate)) {
        throw new Error('Data inválida');
      }
    } catch {
      this.corrections.push('Usando data de fim padrão devido a erro na data fornecida');
      endDate = addMonths(new Date(), 1);
    }

    // Calcular data de início baseada no período
    let startDate: Date;
    if (billingPeriod === 'yearly') {
      startDate = addYears(endDate, -1);
    } else {
      startDate = addMonths(endDate, -1);
    }

    return {
      start: startDate.toISOString(),
      end: endDate.toISOString()
    };
  }

  /**
   * Calcula dias restantes até o fim do período
   */
  calculateDaysRemaining(endDateString: string): number {
    try {
      const endDate = parseISO(endDateString);
      const today = new Date();
      
      if (!isValid(endDate)) {
        return 30; // Fallback padrão
      }
      
      return Math.max(0, differenceInDays(endDate, today));
    } catch {
      return 30; // Fallback padrão
    }
  }

  /**
   * Valida uma string de data
   */
  private validateDate(dateString: string): { isValid: boolean; date: Date } {
    try {
      const date = parseISO(dateString);
      return {
        isValid: isValid(date),
        date
      };
    } catch {
      return {
        isValid: false,
        date: new Date()
      };
    }
  }

  /**
   * Verifica se há problema de epoch time (datas de 1969/1970)
   */
  private isEpochIssue(date: Date): boolean {
    return date.getFullYear() <= 1970;
  }

  /**
   * Gera data de fallback baseada no tipo
   */
  private generateFallbackDate(type: 'current_period' | 'next_month'): Date {
    const now = new Date();
    
    switch (type) {
      case 'next_month':
        return addMonths(now, 1);
      case 'current_period':
        // Fim do mês atual
        return new Date(now.getFullYear(), now.getMonth() + 1, 0);
      default:
        return addMonths(now, 1);
    }
  }

  /**
   * Determina o período de cobrança baseado nos dados
   */
  private determineBillingPeriod(data: any): 'monthly' | 'yearly' {
    // Verificar se há indicação explícita
    if (data.billing_period) {
      return data.billing_period;
    }
    
    // Verificar pelo código do plano
    if (data.plan_code && data.plan_code.includes('YEARLY')) {
      return 'yearly';
    }
    
    // Padrão é mensal
    return 'monthly';
  }

  /**
   * Normaliza o status da assinatura
   */
  private normalizeStatus(status: string): ProcessedSubscriptionData['status'] {
    if (!status) return 'incomplete';
    
    const normalizedStatus = status.toLowerCase();
    const validStatuses: ProcessedSubscriptionData['status'][] = [
      'active', 'canceled', 'past_due', 'trialing', 'incomplete', 'incomplete_expired', 'unpaid'
    ];
    
    if (validStatuses.includes(normalizedStatus as any)) {
      return normalizedStatus as ProcessedSubscriptionData['status'];
    }
    
    // Fallback para status desconhecidos
    return 'incomplete';
  }

  /**
   * Verifica se a assinatura está ativa
   */
  private isSubscriptionActive(status: string, endDateString: string): boolean {
    if (status !== 'active') return false;
    
    try {
      const endDate = parseISO(endDateString);
      const today = new Date();
      return today <= endDate;
    } catch {
      return false;
    }
  }

  /**
   * Calcula próxima data de cobrança
   */
  private calculateNextBillingDate(data: any, currentPeriodEnd: string): string | null {
    if (data.cancel_at_period_end || data.status === 'canceled') {
      return null;
    }
    
    if (data.current_period_end) {
      return data.current_period_end;
    }
    
    return null;
  }

  /**
   * Processa dados de limites do plano
   */
  private processLimitsData(planLimits?: any): ProcessedSubscriptionData['limits'] | undefined {
    if (!planLimits) return undefined;
    
    return {
      appointmentsLimit: planLimits.appointments_limit || 0,
      appointmentsUsed: planLimits.appointments_used || 0,
      appointmentsRemaining: Math.max(0, (planLimits.appointments_limit || 0) - (planLimits.appointments_used || 0)),
      whatsappLimit: planLimits.whatsapp_limit || 0,
      whatsappUsed: planLimits.whatsapp_used || 0,
      whatsappRemaining: Math.max(0, (planLimits.whatsapp_limit || 0) - (planLimits.whatsapp_used || 0))
    };
  }

  /**
   * Avalia a qualidade dos dados
   */
  private assessDataQuality(data: any, planLimits?: any): 'high' | 'medium' | 'low' {
    let score = 0;
    
    // Verificar campos essenciais
    if (data.id) score += 1;
    if (data.status) score += 1;
    if (data.current_period_end) score += 1;
    if (data.plan_code || data.plan_id) score += 1;
    
    // Penalizar por correções necessárias
    score -= this.corrections.length * 0.5;
    
    if (score >= 3.5) return 'high';
    if (score >= 2) return 'medium';
    return 'low';
  }

  /**
   * NOVA FUNÇÃO: Extrai período da tabela plan_limits (fonte de verdade)
   */
  private extractPeriodFromPlanLimits(rawData: any, planLimits?: any): { start: string; end: string } {
    // 1. PRIORIDADE: Usar plan_limits se disponível
    if (planLimits && planLimits.current_period_start && planLimits.current_period_end) {
      const startValidation = this.validateDate(planLimits.current_period_start);
      const endValidation = this.validateDate(planLimits.current_period_end);
      
      if (startValidation.isValid && endValidation.isValid && 
          !this.isEpochIssue(startValidation.date) && !this.isEpochIssue(endValidation.date)) {
        this.corrections.push('Usando datas da tabela plan_limits (fonte confiável)');
        return {
          start: planLimits.current_period_start,
          end: planLimits.current_period_end
        };
      } else {
        this.corrections.push('Datas inválidas em plan_limits, aplicando correção');
      }
    }

    // 2. FALLBACK: Tentar usar subscription (mas geralmente é null)
    if (rawData.current_period_start && rawData.current_period_end) {
      const startValidation = this.validateDate(rawData.current_period_start);
      const endValidation = this.validateDate(rawData.current_period_end);
      
      if (startValidation.isValid && endValidation.isValid && 
          !this.isEpochIssue(startValidation.date) && !this.isEpochIssue(endValidation.date)) {
        this.corrections.push('Usando datas da subscription (plan_limits não disponível)');
        return {
          start: rawData.current_period_start,
          end: rawData.current_period_end
        };
      }
    }

    // 3. ÚLTIMO RECURSO: Gerar período baseado na data de criação
    this.corrections.push('Gerando período baseado na data de criação (dados originais inválidos)');
    const createdDate = this.getCreationDate(rawData, planLimits);
    const billingPeriod = this.determineBillingPeriod(rawData);
    
    return this.calculatePeriodFromCreationDate(createdDate, billingPeriod);
  }

  /**
   * NOVA FUNÇÃO: Obtém data de criação mais confiável
   */
  private getCreationDate(rawData: any, planLimits?: any): Date {
    // Priorizar plan_limits.created_at se disponível
    if (planLimits && planLimits.created_at) {
      const planLimitsCreated = this.validateDate(planLimits.created_at);
      if (planLimitsCreated.isValid && !this.isEpochIssue(planLimitsCreated.date)) {
        return planLimitsCreated.date;
      }
    }

    // Fallback para subscription.created_at
    if (rawData.created_at) {
      const subscriptionCreated = this.validateDate(rawData.created_at);
      if (subscriptionCreated.isValid && !this.isEpochIssue(subscriptionCreated.date)) {
        return subscriptionCreated.date;
      }
    }

    // Último recurso: data atual
    return new Date();
  }

  /**
   * NOVA FUNÇÃO: Calcula período baseado na data de criação
   */
  private calculatePeriodFromCreationDate(creationDate: Date, billingPeriod: 'monthly' | 'yearly'): { start: string; end: string } {
    const now = new Date();
    let periodStart: Date;
    let periodEnd: Date;

    // Se a criação foi há mais de um período, calcular o período atual
    if (billingPeriod === 'yearly') {
      const yearsSinceCreation = now.getFullYear() - creationDate.getFullYear();
      periodStart = addYears(creationDate, yearsSinceCreation);
      periodEnd = addYears(periodStart, 1);
      
      // Se o período calculado já passou, avançar para o próximo
      if (periodEnd < now) {
        periodStart = addYears(periodStart, 1);
        periodEnd = addYears(periodEnd, 1);
      }
    } else {
      // Calcular quantos meses se passaram desde a criação
      const monthsSinceCreation = (now.getFullYear() - creationDate.getFullYear()) * 12 + 
                                  (now.getMonth() - creationDate.getMonth());
      
      periodStart = addMonths(creationDate, monthsSinceCreation);
      periodEnd = addMonths(periodStart, 1);
      
      // Se o período calculado já passou, avançar para o próximo
      if (periodEnd < now) {
        periodStart = addMonths(periodStart, 1);
        periodEnd = addMonths(periodEnd, 1);
      }
    }

    return {
      start: periodStart.toISOString(),
      end: periodEnd.toISOString()
    };
  }

  /**
   * NOVA FUNÇÃO: Calcula próxima data de cobrança baseada em plan_limits
   */
  private calculateNextBillingDateFromPlanLimits(rawData: any, currentPeriodEnd: string): string | null {
    if (rawData.cancel_at_period_end || rawData.status === 'canceled') {
      return null;
    }
    
    // A próxima cobrança é no final do período atual (baseado em plan_limits)
    return currentPeriodEnd;
  }

  /**
   * NOVA FUNÇÃO: Avalia qualidade dos dados considerando plan_limits
   */
  private assessDataQualityWithPlanLimits(rawData: any, planLimits?: any): 'high' | 'medium' | 'low' {
    let score = 0;
    
    // Verificar campos essenciais da subscription
    if (rawData.id) score += 1;
    if (rawData.status) score += 1;
    if (rawData.plan_code || rawData.plan_id) score += 1;
    
    // BONUS: Se plan_limits está disponível e válido
    if (planLimits) {
      score += 2; // Plan limits disponível é um grande plus
      
      if (planLimits.current_period_start && planLimits.current_period_end) {
        const startValid = this.validateDate(planLimits.current_period_start);
        const endValid = this.validateDate(planLimits.current_period_end);
        
        if (startValid.isValid && endValid.isValid && 
            !this.isEpochIssue(startValid.date) && !this.isEpochIssue(endValid.date)) {
          score += 2; // Datas válidas em plan_limits
        }
      }
      
      if (typeof planLimits.appointments_used === 'number' && 
          typeof planLimits.whatsapp_messages_used === 'number') {
        score += 1; // Dados de uso disponíveis
      }
    }
    
    // Penalizar por correções necessárias
    score -= this.corrections.length * 0.3;
    
    if (score >= 6) return 'high';
    if (score >= 3) return 'medium';
    return 'low';
  }

  /**
   * NOVO: Obtém a data do último pagamento baseada nos dados da plan_limits
   * A plan_limits é atualizada quando há pagamentos, então usamos essas informações
   */
  private getLastPaymentDate(subscriptionData: any, planLimits?: any): Date | null {
    // 1. Se plan_limits tem current_period_start válido, usar como base
    if (planLimits && planLimits.current_period_start) {
      const validation = this.validateDate(planLimits.current_period_start);
      if (validation.isValid && !this.isEpochIssue(validation.date)) {
        // O current_period_start representa quando o último ciclo de pagamento começou
        return validation.date;
      }
    }
    
    // 2. Usar created_at da plan_limits como data de adesão (primeiro pagamento)
    if (planLimits && planLimits.created_at) {
      const validation = this.validateDate(planLimits.created_at);
      if (validation.isValid && !this.isEpochIssue(validation.date)) {
        return validation.date;
      }
    }
    
    // 3. Usar updated_at da plan_limits como proxy (pode indicar renovação)
    if (planLimits && planLimits.updated_at) {
      const validation = this.validateDate(planLimits.updated_at);
      if (validation.isValid && !this.isEpochIssue(validation.date)) {
        // Só usar se foi atualizado recentemente (últimos 35 dias)
        const daysSinceUpdate = differenceInDays(new Date(), validation.date);
        if (daysSinceUpdate <= 35) {
          return validation.date;
        }
      }
    }
    
    // 4. Fallback: tentar dados da subscription
    if (subscriptionData.created_at) {
      const validation = this.validateDate(subscriptionData.created_at);
      if (validation.isValid && !this.isEpochIssue(validation.date)) {
        return validation.date;
      }
    }
    
    return null;
  }

  /**
   * NOVO: Calcula a próxima data de cobrança baseada no último pagamento
   * A lógica é: se o último pagamento foi dia X, o próximo será no mesmo dia do próximo mês
   */
  private calculateNextBillingFromLastPayment(lastPaymentDate: Date): Date {
    const now = new Date();
    const paymentDay = lastPaymentDate.getDate();
    
    // Começar com o mês seguinte ao último pagamento
    let nextBillingDate = addMonths(lastPaymentDate, 1);
    
    // Ajustar para o mesmo dia do mês (lidar com meses com diferentes números de dias)
    const targetMonth = nextBillingDate.getMonth();
    const targetYear = nextBillingDate.getFullYear();
    
    // Verificar se o dia existe no mês de destino
    const lastDayOfTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
    const adjustedDay = Math.min(paymentDay, lastDayOfTargetMonth);
    
    nextBillingDate = new Date(targetYear, targetMonth, adjustedDay);
    
    // Se a data calculada já passou, avançar para o próximo mês
    while (nextBillingDate <= now) {
      nextBillingDate = addMonths(nextBillingDate, 1);
      
      // Reajustar o dia para o novo mês
      const newTargetMonth = nextBillingDate.getMonth();
      const newTargetYear = nextBillingDate.getFullYear();
      const newLastDayOfMonth = new Date(newTargetYear, newTargetMonth + 1, 0).getDate();
      const newAdjustedDay = Math.min(paymentDay, newLastDayOfMonth);
      
      nextBillingDate = new Date(newTargetYear, newTargetMonth, newAdjustedDay);
    }
    
    return nextBillingDate;
  }

  /**
   * NOVO: Calcula período baseado nos dados da tabela stripe_payments
   * Esta é a fonte mais confiável para ciclos de cobrança
   */
  private async calculatePeriodFromStripePayments(userId?: string, subscriptionData?: any, planLimits?: any): Promise<{ start: string; end: string } | null> {
    if (!userId) {
      return null;
    }

    try {
      const lastPayment = await stripePaymentService.getLastPayment(userId);
      
      if (!lastPayment) {
        console.log('Nenhum pagamento encontrado na tabela stripe_payments para usuário:', userId);
        return null;
      }

      this.corrections.push('Usando dados da tabela stripe_payments (fonte mais confiável)');
      
      return {
        start: lastPayment.currentPeriodStart,
        end: lastPayment.currentPeriodEnd
      };
      
    } catch (error) {
      console.error('Erro ao buscar dados de pagamento do Stripe:', error);
      this.corrections.push('Erro ao acessar dados de pagamento do Stripe, usando fallback');
      return null;
    }
  }

  /**
   * NOVO: Calcula período baseado na data do último pagamento
   * Mantém a consistência do ciclo de cobrança
   */
  private calculatePeriodFromLastPayment(lastPaymentDate: Date): { start: string; end: string } {
    const nextBillingDate = this.calculateNextBillingFromLastPayment(lastPaymentDate);
    const currentPeriodStart = addMonths(nextBillingDate, -1);
    
    // Ajustar o dia de início para ser o mesmo dia do último pagamento
    const paymentDay = lastPaymentDate.getDate();
    const startMonth = currentPeriodStart.getMonth();
    const startYear = currentPeriodStart.getFullYear();
    
    // Verificar se o dia existe no mês de início
    const lastDayOfStartMonth = new Date(startYear, startMonth + 1, 0).getDate();
    const adjustedStartDay = Math.min(paymentDay, lastDayOfStartMonth);
    
    const adjustedStart = new Date(startYear, startMonth, adjustedStartDay);
    
    return {
      start: adjustedStart.toISOString(),
      end: nextBillingDate.toISOString()
    };
  }

  /**
   * Cria dados de assinatura para plano gratuito (atualizado para usar plan_limits)
   */
  private createFreeSubscriptionData(planLimits?: any): ProcessedSubscriptionData {
    const now = new Date();
    let startOfMonth: Date;
    let endOfMonth: Date;
    
    // Se plan_limits está disponível para plano gratuito, usar essas datas
    if (planLimits && planLimits.current_period_start && planLimits.current_period_end) {
      const startValidation = this.validateDate(planLimits.current_period_start);
      const endValidation = this.validateDate(planLimits.current_period_end);
      
      if (startValidation.isValid && endValidation.isValid) {
        startOfMonth = startValidation.date;
        endOfMonth = endValidation.date;
      } else {
        startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      }
    } else {
      startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    }
    
    return {
      id: 'free',
      planCode: 'FREE',
      planName: 'Plano Gratuito',
      status: 'active',
      
      currentPeriodStart: startOfMonth.toISOString(),
      currentPeriodEnd: endOfMonth.toISOString(),
      nextBillingDate: null,
      canceledAt: null,
      
      daysRemaining: differenceInDays(endOfMonth, now),
      isActive: true,
      isCanceled: false,
      cancelAtPeriodEnd: false,
      
      limits: this.processLimitsData(planLimits),
      
      dataQuality: planLimits ? 'high' : 'medium',
      corrections: planLimits ? ['Usando dados de plan_limits para plano gratuito'] : ['Usando dados padrão para plano gratuito']
    };
  }
}

/**
 * Instância singleton do processador
 */
export const subscriptionDataProcessor = new SubscriptionDataProcessor();