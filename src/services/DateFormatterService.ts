import { format, parseISO, isValid, addMonths, addYears, addDays, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';

/**
 * Tipos de fallback para datas
 */
export type FallbackType = 'next_month' | 'current_period' | 'end_of_month' | 'next_billing';

/**
 * Tipos de período de cobrança
 */
export type BillingPeriod = 'monthly' | 'yearly';

/**
 * Resultado do cálculo de período
 */
interface PeriodCalculationResult {
  start: string;
  end: string;
  isCalculated: boolean;
  daysInPeriod: number;
  daysRemaining: number;
}

/**
 * Resultado da validação de data
 */
interface DateValidationResult {
  isValid: boolean;
  date: Date;
  hasEpochIssue: boolean;
  originalValue: string | null;
}

/**
 * Serviço para formatação robusta de datas com fallbacks
 */
export class DateFormatterService {
  private readonly DEFAULT_FORMAT = "dd 'de' MMMM 'de' yyyy";
  private readonly SHORT_FORMAT = "dd/MM/yyyy";
  
  /**
   * Formata uma data de assinatura com fallback robusto
   */
  formatSubscriptionDate(
    dateString: string | null, 
    fallbackType: FallbackType = 'next_month'
  ): string {
    const validation = this.validateDateString(dateString);
    
    if (!validation.isValid || validation.hasEpochIssue) {
      const fallbackDate = this.generateFallbackDate(fallbackType);
      console.warn(`Data inválida ou com problema de epoch: ${dateString}, usando fallback: ${fallbackDate.toISOString()}`);
      return format(fallbackDate, this.DEFAULT_FORMAT, { locale: ptBR });
    }
    
    return format(validation.date, this.DEFAULT_FORMAT, { locale: ptBR });
  }

  /**
   * Formata um período (data de início - data de fim)
   */
  formatPeriodRange(startDate: string, endDate: string): string {
    const startValidation = this.validateDateString(startDate);
    const endValidation = this.validateDateString(endDate);
    
    let formattedStart: string;
    let formattedEnd: string;
    
    // Se há problemas com as datas, usar período atual como fallback
    if (!startValidation.isValid || startValidation.hasEpochIssue || 
        !endValidation.isValid || endValidation.hasEpochIssue) {
      
      const now = new Date();
      const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const currentMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      
      formattedStart = format(currentMonthStart, this.SHORT_FORMAT, { locale: ptBR });
      formattedEnd = format(currentMonthEnd, this.SHORT_FORMAT, { locale: ptBR });
    } else {
      formattedStart = format(startValidation.date, this.SHORT_FORMAT, { locale: ptBR });
      formattedEnd = format(endValidation.date, this.SHORT_FORMAT, { locale: ptBR });
    }
    
    return `${formattedStart} - ${formattedEnd}`;
  }

  /**
   * Formata data para exibição curta
   */
  formatShortDate(dateString: string | null): string {
    const validation = this.validateDateString(dateString);
    
    if (!validation.isValid || validation.hasEpochIssue) {
      const fallbackDate = this.generateFallbackDate('next_month');
      return format(fallbackDate, this.SHORT_FORMAT, { locale: ptBR });
    }
    
    return format(validation.date, this.SHORT_FORMAT, { locale: ptBR });
  }

  /**
   * Formata data para exibição longa
   */
  formatLongDate(dateString: string | null): string {
    return this.formatSubscriptionDate(dateString, 'next_month');
  }

  /**
   * Valida uma string de data
   */
  validateDate(dateString: string | null): boolean {
    const validation = this.validateDateString(dateString);
    return validation.isValid && !validation.hasEpochIssue;
  }

  /**
   * Verifica se há problema de epoch time
   */
  isEpochIssue(date: Date): boolean {
    return date.getFullYear() <= 1970;
  }

  /**
   * Gera data de fallback baseada no tipo
   */
  generateFallbackDate(type: FallbackType): Date {
    const now = new Date();
    
    switch (type) {
      case 'next_month':
        return addMonths(now, 1);
      
      case 'current_period':
        // Para período atual, usar início do mês atual
        return new Date(now.getFullYear(), now.getMonth(), 1);
      
      case 'end_of_month':
        // Fim do mês atual
        return new Date(now.getFullYear(), now.getMonth() + 1, 0);
      
      case 'next_billing':
        // Próxima cobrança (fim do próximo mês)
        return new Date(now.getFullYear(), now.getMonth() + 2, 0);
      
      default:
        return addMonths(now, 1);
    }
  }

  /**
   * Calcula período baseado na data de cobrança do Stripe
   * CORREÇÃO: A data de fim (current_period_end) representa quando o período atual termina
   * e quando será feita a próxima cobrança, baseada no ciclo do último pagamento
   */
  calculatePeriodFromStripeData(
    currentPeriodEndString: string, 
    billingPeriod: BillingPeriod
  ): PeriodCalculationResult {
    const endValidation = this.validateDateString(currentPeriodEndString);
    
    if (!endValidation.isValid || endValidation.hasEpochIssue) {
      // CORREÇÃO: Usar fallbacks que mantêm consistência do ciclo de cobrança
      const fallbackEnd = this.generateFallbackDate('next_billing');
      const fallbackStart = this.calculatePeriodStartFromBillingDate(fallbackEnd, billingPeriod);
      const daysInPeriod = differenceInDays(fallbackEnd, fallbackStart);
      
      return {
        start: fallbackStart.toISOString(),
        end: fallbackEnd.toISOString(),
        isCalculated: true,
        daysInPeriod,
        daysRemaining: Math.max(0, differenceInDays(fallbackEnd, new Date()))
      };
    }
    
    // CORREÇÃO: Calcular início baseado na data de cobrança (mantendo o mesmo dia do mês)
    const periodEnd = endValidation.date;
    const periodStart = this.calculatePeriodStartFromBillingDate(periodEnd, billingPeriod);
    const daysInPeriod = differenceInDays(periodEnd, periodStart);
    const daysRemaining = Math.max(0, differenceInDays(periodEnd, new Date()));
    
    return {
      start: periodStart.toISOString(),
      end: periodEnd.toISOString(),
      isCalculated: false,
      daysInPeriod,
      daysRemaining
    };
  }

  /**
   * NOVO: Calcula data de início do período baseada na data de cobrança
   * Mantém o mesmo dia do mês para consistência do ciclo de cobrança
   */
  private calculatePeriodStartFromBillingDate(billingDate: Date, billingPeriod: BillingPeriod): Date {
    const billingDay = billingDate.getDate();
    
    let startDate: Date;
    
    switch (billingPeriod) {
      case 'monthly':
        // Para período mensal, voltar exatamente 1 mês mantendo o mesmo dia
        startDate = addMonths(billingDate, -1);
        break;
      
      case 'yearly':
        // Para período anual, voltar exatamente 1 ano mantendo o mesmo dia
        startDate = addYears(billingDate, -1);
        break;
      
      default:
        startDate = addMonths(billingDate, -1);
        break;
    }
    
    // Ajustar para o mesmo dia do mês (lidar com meses com diferentes números de dias)
    const targetMonth = startDate.getMonth();
    const targetYear = startDate.getFullYear();
    
    // Verificar se o dia existe no mês de destino
    const lastDayOfTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
    const adjustedDay = Math.min(billingDay, lastDayOfTargetMonth);
    
    return new Date(targetYear, targetMonth, adjustedDay);
  }

  /**
   * Calcula data de início do período baseada na data de fim do Stripe
   * Usa a lógica de ciclo real do Stripe (mês/ano exatos)
   * @deprecated Use calculatePeriodStartFromBillingDate instead
   */
  private calculateStripePeriodStart(endDate: Date, billingPeriod: BillingPeriod): Date {
    return this.calculatePeriodStartFromBillingDate(endDate, billingPeriod);
  }

  /**
   * Calcula período baseado na data de fim e tipo de cobrança
   * Mantido para compatibilidade, mas recomenda-se usar calculatePeriodFromStripeData
   */
  calculatePeriodFromEnd(
    endDateString: string, 
    billingPeriod: BillingPeriod
  ): PeriodCalculationResult {
    return this.calculatePeriodFromStripeData(endDateString, billingPeriod);
  }

  /**
   * Calcula próxima data de cobrança baseada no período atual do Stripe
   * CORREÇÃO: A próxima cobrança será na data de fim do período atual,
   * mantendo o mesmo dia do mês do pagamento anterior
   */
  calculateNextBillingDate(
    currentPeriodEndDate: string,
    billingPeriod: BillingPeriod
  ): { date: string; isCalculated: boolean } {
    const endValidation = this.validateDateString(currentPeriodEndDate);
    
    if (!endValidation.isValid || endValidation.hasEpochIssue) {
      const fallbackDate = this.generateFallbackDate('next_billing');
      return {
        date: fallbackDate.toISOString(),
        isCalculated: true
      };
    }
    
    // CORREÇÃO: A próxima cobrança é exatamente na data de fim do período atual
    // Esta data já deve estar alinhada com o ciclo do último pagamento
    return {
      date: endValidation.date.toISOString(),
      isCalculated: false
    };
  }

  /**
   * Calcula quando será a cobrança após a próxima
   * CORREÇÃO: Mantém o mesmo dia do mês para consistência do ciclo
   */
  calculateFollowingBillingDate(
    currentPeriodEndDate: string,
    billingPeriod: BillingPeriod
  ): { date: string; isCalculated: boolean } {
    const endValidation = this.validateDateString(currentPeriodEndDate);
    
    if (!endValidation.isValid || endValidation.hasEpochIssue) {
      const fallbackDate = this.generateFallbackDate('next_billing');
      const followingDate = this.calculateNextBillingFromDate(fallbackDate, billingPeriod);
      
      return {
        date: followingDate.toISOString(),
        isCalculated: true
      };
    }
    
    // CORREÇÃO: Calcular a cobrança seguinte mantendo o mesmo dia do mês
    const followingBillingDate = this.calculateNextBillingFromDate(endValidation.date, billingPeriod);
    
    return {
      date: followingBillingDate.toISOString(),
      isCalculated: false
    };
  }

  /**
   * Formata data relativa (ex: "em 15 dias", "há 3 dias")
   */
  formatRelativeDate(dateString: string | null): string {
    const validation = this.validateDateString(dateString);
    
    if (!validation.isValid || validation.hasEpochIssue) {
      return 'Data não disponível';
    }
    
    const now = new Date();
    const targetDate = validation.date;
    const diffInDays = Math.floor((targetDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffInDays === 0) {
      return 'Hoje';
    } else if (diffInDays === 1) {
      return 'Amanhã';
    } else if (diffInDays === -1) {
      return 'Ontem';
    } else if (diffInDays > 0) {
      return `Em ${diffInDays} dias`;
    } else {
      return `Há ${Math.abs(diffInDays)} dias`;
    }
  }

  /**
   * Formata período de cobrança do Stripe de forma amigável
   */
  formatStripeBillingPeriod(
    currentPeriodStart: string | null,
    currentPeriodEnd: string | null,
    billingPeriod: BillingPeriod
  ): string {
    const startValidation = this.validateDateString(currentPeriodStart);
    const endValidation = this.validateDateString(currentPeriodEnd);
    
    // Se temos dados válidos, usar eles
    if (startValidation.isValid && !startValidation.hasEpochIssue && 
        endValidation.isValid && !endValidation.hasEpochIssue) {
      return this.formatPeriodRange(currentPeriodStart!, currentPeriodEnd!);
    }
    
    // Se só temos a data de fim válida, calcular o início
    if (endValidation.isValid && !endValidation.hasEpochIssue) {
      const calculatedPeriod = this.calculatePeriodFromStripeData(currentPeriodEnd!, billingPeriod);
      return this.formatPeriodRange(calculatedPeriod.start, calculatedPeriod.end);
    }
    
    // Fallback completo
    const fallbackPeriod = this.calculatePeriodFromStripeData('', billingPeriod);
    return this.formatPeriodRange(fallbackPeriod.start, fallbackPeriod.end);
  }

  /**
   * Calcula dias restantes até a próxima cobrança
   */
  calculateDaysUntilNextBilling(currentPeriodEnd: string | null): number {
    const validation = this.validateDateString(currentPeriodEnd);
    
    if (!validation.isValid || validation.hasEpochIssue) {
      // Fallback: assumir fim do mês atual
      const fallbackEnd = this.generateFallbackDate('end_of_month');
      return Math.max(0, differenceInDays(fallbackEnd, new Date()));
    }
    
    return Math.max(0, differenceInDays(validation.date, new Date()));
  }

  /**
   * Verifica se a assinatura está próxima do vencimento (menos de 7 dias)
   */
  isNearBillingDate(currentPeriodEnd: string | null): boolean {
    const daysRemaining = this.calculateDaysUntilNextBilling(currentPeriodEnd);
    return daysRemaining <= 7;
  }

  /**
   * Formata data de cobrança com contexto
   */
  formatBillingDateWithContext(currentPeriodEnd: string | null): string {
    const validation = this.validateDateString(currentPeriodEnd);
    
    if (!validation.isValid || validation.hasEpochIssue) {
      return 'Data de cobrança não disponível';
    }
    
    const daysRemaining = this.calculateDaysUntilNextBilling(currentPeriodEnd);
    const formattedDate = this.formatSubscriptionDate(currentPeriodEnd);
    
    if (daysRemaining === 0) {
      return `${formattedDate} (hoje)`;
    } else if (daysRemaining === 1) {
      return `${formattedDate} (amanhã)`;
    } else if (daysRemaining <= 7) {
      return `${formattedDate} (em ${daysRemaining} dias)`;
    } else {
      return formattedDate;
    }
  }

  /**
   * Valida string de data internamente com suporte a timestamps do Stripe
   */
  private validateDateString(dateString: string | null): DateValidationResult {
    if (!dateString) {
      return {
        isValid: false,
        date: new Date(),
        hasEpochIssue: false,
        originalValue: dateString
      };
    }
    
    try {
      let date: Date;
      
      // Verificar se é um timestamp Unix (números apenas)
      if (/^\d+$/.test(dateString)) {
        const timestamp = parseInt(dateString);
        // Stripe usa timestamps em segundos, JavaScript usa milissegundos
        date = new Date(timestamp * 1000);
      } else {
        // Tentar parsear como ISO string
        date = parseISO(dateString);
      }
      
      const isValidDate = isValid(date);
      const hasEpochIssue = isValidDate ? this.isEpochIssue(date) : false;
      
      return {
        isValid: isValidDate,
        date: isValidDate ? date : new Date(),
        hasEpochIssue,
        originalValue: dateString
      };
    } catch (error) {
      console.warn(`Erro ao validar data: ${dateString}`, error);
      return {
        isValid: false,
        date: new Date(),
        hasEpochIssue: false,
        originalValue: dateString
      };
    }
  }

  /**
   * Converte timestamp Unix do Stripe para Date
   */
  parseStripeTimestamp(timestamp: number | string): Date | null {
    try {
      const numericTimestamp = typeof timestamp === 'string' ? parseInt(timestamp) : timestamp;
      
      if (isNaN(numericTimestamp) || numericTimestamp <= 0) {
        return null;
      }
      
      // Stripe usa timestamps em segundos
      const date = new Date(numericTimestamp * 1000);
      
      if (!isValid(date) || this.isEpochIssue(date)) {
        return null;
      }
      
      return date;
    } catch (error) {
      console.warn(`Erro ao converter timestamp do Stripe: ${timestamp}`, error);
      return null;
    }
  }

  /**
   * Formata timestamp do Stripe diretamente
   */
  formatStripeTimestamp(timestamp: number | string, fallbackType: FallbackType = 'next_month'): string {
    const date = this.parseStripeTimestamp(timestamp);
    
    if (!date) {
      const fallbackDate = this.generateFallbackDate(fallbackType);
      console.warn(`Timestamp inválido do Stripe: ${timestamp}, usando fallback`);
      return format(fallbackDate, this.DEFAULT_FORMAT, { locale: ptBR });
    }
    
    return format(date, this.DEFAULT_FORMAT, { locale: ptBR });
  }

  /**
   * NOVO: Calcula próxima data de cobrança mantendo o mesmo dia do mês
   * Usado para manter consistência no ciclo de cobrança
   */
  private calculateNextBillingFromDate(currentDate: Date, billingPeriod: BillingPeriod): Date {
    const currentDay = currentDate.getDate();
    
    let nextBillingDate: Date;
    
    switch (billingPeriod) {
      case 'monthly':
        nextBillingDate = addMonths(currentDate, 1);
        break;
      
      case 'yearly':
        nextBillingDate = addYears(currentDate, 1);
        break;
      
      default:
        nextBillingDate = addMonths(currentDate, 1);
        break;
    }
    
    // Ajustar para o mesmo dia do mês (lidar com meses com diferentes números de dias)
    const targetMonth = nextBillingDate.getMonth();
    const targetYear = nextBillingDate.getFullYear();
    
    // Verificar se o dia existe no mês de destino
    const lastDayOfTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
    const adjustedDay = Math.min(currentDay, lastDayOfTargetMonth);
    
    return new Date(targetYear, targetMonth, adjustedDay);
  }
}

/**
 * Instância singleton do serviço de formatação de datas
 */
export const dateFormatterService = new DateFormatterService();