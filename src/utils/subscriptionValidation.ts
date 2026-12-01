import { parseISO, isValid, isBefore, isAfter } from 'date-fns';

/**
 * Resultado da validação de dados de assinatura
 */
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  corrections: string[];
}

/**
 * Configurações de validação
 */
export interface ValidationConfig {
  strictMode: boolean;
  allowFutureDates: boolean;
  maxFutureDays: number;
  minValidYear: number;
}

/**
 * Validador de dados de assinatura
 */
export class SubscriptionValidator {
  private config: ValidationConfig;

  constructor(config: Partial<ValidationConfig> = {}) {
    this.config = {
      strictMode: false,
      allowFutureDates: true,
      maxFutureDays: 365 * 2, // 2 anos no futuro
      minValidYear: 2020,
      ...config
    };
  }

  /**
   * Valida dados completos de assinatura
   */
  validateSubscriptionData(data: any): ValidationResult {
    const result: ValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
      corrections: []
    };

    // Validar campos obrigatórios
    this.validateRequiredFields(data, result);
    
    // Validar datas
    this.validateDates(data, result);
    
    // Validar status
    this.validateStatus(data, result);
    
    // Validar consistência dos dados
    this.validateDataConsistency(data, result);
    
    // Validar limites se presentes
    if (data.limits) {
      this.validateLimits(data.limits, result);
    }

    // Determinar se é válido baseado nos erros
    result.isValid = result.errors.length === 0;

    return result;
  }

  /**
   * Valida apenas datas de assinatura
   */
  validateSubscriptionDates(data: any): ValidationResult {
    const result: ValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
      corrections: []
    };

    this.validateDates(data, result);
    result.isValid = result.errors.length === 0;

    return result;
  }

  /**
   * Valida campos obrigatórios
   */
  private validateRequiredFields(data: any, result: ValidationResult): void {
    const requiredFields = ['id', 'status'];
    
    for (const field of requiredFields) {
      if (!data[field]) {
        if (this.config.strictMode) {
          result.errors.push(`Campo obrigatório ausente: ${field}`);
        } else {
          result.warnings.push(`Campo obrigatório ausente: ${field}`);
          result.corrections.push(`Será usado valor padrão para ${field}`);
        }
      }
    }

    // Validar identificação do plano
    if (!data.plan_code && !data.plan_id) {
      result.warnings.push('Identificação do plano não encontrada');
      result.corrections.push('Será assumido plano gratuito');
    }
  }

  /**
   * Valida datas da assinatura
   */
  private validateDates(data: any, result: ValidationResult): void {
    const dateFields = [
      'current_period_start',
      'current_period_end',
      'created_at',
      'canceled_at'
    ];

    for (const field of dateFields) {
      if (data[field]) {
        const validation = this.validateSingleDate(data[field], field);
        
        if (!validation.isValid) {
          result.errors.push(...validation.errors);
        }
        
        result.warnings.push(...validation.warnings);
        result.corrections.push(...validation.corrections);
      }
    }

    // Validar consistência entre datas
    this.validateDateConsistency(data, result);
  }

  /**
   * Valida uma única data
   */
  private validateSingleDate(dateString: string, fieldName: string): ValidationResult {
    const result: ValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
      corrections: []
    };

    try {
      const date = parseISO(dateString);
      
      if (!isValid(date)) {
        result.isValid = false;
        result.errors.push(`Data inválida em ${fieldName}: ${dateString}`);
        return result;
      }

      // Verificar problema de epoch time
      if (date.getFullYear() <= 1970) {
        result.warnings.push(`Possível problema de epoch time em ${fieldName}: ${dateString}`);
        result.corrections.push(`Data de ${fieldName} será corrigida`);
      }

      // Verificar ano mínimo válido
      if (date.getFullYear() < this.config.minValidYear) {
        result.warnings.push(`Data muito antiga em ${fieldName}: ${dateString}`);
        result.corrections.push(`Data de ${fieldName} será ajustada`);
      }

      // Verificar datas muito no futuro
      if (this.config.allowFutureDates) {
        const maxFutureDate = new Date();
        maxFutureDate.setDate(maxFutureDate.getDate() + this.config.maxFutureDays);
        
        if (isAfter(date, maxFutureDate)) {
          result.warnings.push(`Data muito no futuro em ${fieldName}: ${dateString}`);
        }
      }

    } catch (error) {
      result.isValid = false;
      result.errors.push(`Erro ao processar data em ${fieldName}: ${error}`);
    }

    return result;
  }

  /**
   * Valida consistência entre datas
   */
  private validateDateConsistency(data: any, result: ValidationResult): void {
    const startDate = data.current_period_start;
    const endDate = data.current_period_end;
    const createdAt = data.created_at;
    const canceledAt = data.canceled_at;

    // Verificar se período de início é antes do fim
    if (startDate && endDate) {
      try {
        const start = parseISO(startDate);
        const end = parseISO(endDate);
        
        if (isValid(start) && isValid(end) && isAfter(start, end)) {
          result.errors.push('Data de início do período é posterior à data de fim');
        }
      } catch {
        // Erro já capturado na validação individual
      }
    }

    // Verificar se data de criação é antes do período atual
    if (createdAt && startDate) {
      try {
        const created = parseISO(createdAt);
        const start = parseISO(startDate);
        
        if (isValid(created) && isValid(start) && isAfter(created, start)) {
          result.warnings.push('Data de criação é posterior ao início do período atual');
        }
      } catch {
        // Erro já capturado na validação individual
      }
    }

    // Verificar se data de cancelamento é válida
    if (canceledAt) {
      try {
        const canceled = parseISO(canceledAt);
        const now = new Date();
        
        if (isValid(canceled) && isAfter(canceled, now)) {
          result.warnings.push('Data de cancelamento está no futuro');
        }
      } catch {
        // Erro já capturado na validação individual
      }
    }
  }

  /**
   * Valida status da assinatura
   */
  private validateStatus(data: any, result: ValidationResult): void {
    const validStatuses = [
      'active', 'canceled', 'past_due', 'trialing', 
      'incomplete', 'incomplete_expired', 'unpaid'
    ];

    if (data.status && !validStatuses.includes(data.status.toLowerCase())) {
      result.warnings.push(`Status desconhecido: ${data.status}`);
      result.corrections.push('Status será normalizado para valor válido');
    }

    // Validar consistência do status
    if (data.status === 'canceled' && !data.canceled_at) {
      result.warnings.push('Assinatura marcada como cancelada mas sem data de cancelamento');
    }

    if (data.canceled_at && data.status !== 'canceled') {
      result.warnings.push('Data de cancelamento presente mas status não é "canceled"');
    }
  }

  /**
   * Valida consistência geral dos dados
   */
  private validateDataConsistency(data: any, result: ValidationResult): void {
    // Verificar se cancel_at_period_end é consistente
    if (data.cancel_at_period_end && data.status === 'canceled') {
      result.warnings.push('Assinatura já cancelada mas marcada para cancelar no fim do período');
    }

    // Verificar se há dados de período para assinaturas ativas
    if (data.status === 'active' && (!data.current_period_start || !data.current_period_end)) {
      result.warnings.push('Assinatura ativa sem dados de período definidos');
      result.corrections.push('Período será calculado baseado em valores padrão');
    }
  }

  /**
   * Valida dados de limites
   */
  private validateLimits(limits: any, result: ValidationResult): void {
    const numericFields = [
      'appointmentsLimit', 'appointmentsUsed', 'appointmentsRemaining',
      'whatsappLimit', 'whatsappUsed', 'whatsappRemaining'
    ];

    for (const field of numericFields) {
      if (limits[field] !== undefined && (typeof limits[field] !== 'number' || limits[field] < 0)) {
        result.warnings.push(`Valor inválido para ${field}: ${limits[field]}`);
        result.corrections.push(`Valor de ${field} será corrigido para 0`);
      }
    }

    // Verificar consistência dos limites
    if (limits.appointmentsUsed > limits.appointmentsLimit && limits.appointmentsLimit > 0) {
      result.warnings.push('Uso de agendamentos excede o limite definido');
    }

    if (limits.whatsappUsed > limits.whatsappLimit && limits.whatsappLimit > 0) {
      result.warnings.push('Uso de WhatsApp excede o limite definido');
    }

    // Verificar cálculo de valores restantes
    const expectedAppointmentsRemaining = Math.max(0, limits.appointmentsLimit - limits.appointmentsUsed);
    if (limits.appointmentsRemaining !== expectedAppointmentsRemaining) {
      result.warnings.push('Cálculo de agendamentos restantes está incorreto');
      result.corrections.push('Valor de agendamentos restantes será recalculado');
    }

    const expectedWhatsappRemaining = Math.max(0, limits.whatsappLimit - limits.whatsappUsed);
    if (limits.whatsappRemaining !== expectedWhatsappRemaining) {
      result.warnings.push('Cálculo de mensagens WhatsApp restantes está incorreto');
      result.corrections.push('Valor de mensagens WhatsApp restantes será recalculado');
    }
  }
}

/**
 * Instância padrão do validador
 */
export const subscriptionValidator = new SubscriptionValidator();

/**
 * Instância do validador em modo estrito
 */
export const strictSubscriptionValidator = new SubscriptionValidator({
  strictMode: true,
  allowFutureDates: false,
  maxFutureDays: 30
});