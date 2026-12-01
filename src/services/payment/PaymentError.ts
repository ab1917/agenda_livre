/**
 * Classe para representar erros específicos do sistema de pagamento
 */
export class PaymentError extends Error {
  public code: string;
  public httpStatus?: number;
  public providerMessage?: string;
  public retry?: boolean;

  constructor(message: string, options: {
    code: string;
    httpStatus?: number;
    providerMessage?: string;
    retry?: boolean;
    cause?: Error;
  }) {
    super(message);
    this.name = 'PaymentError';
    this.code = options.code;
    this.httpStatus = options.httpStatus;
    this.providerMessage = options.providerMessage;
    this.retry = options.retry || false;
    
    // Preserva o stack trace
    if (options.cause && Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  /**
   * Erro de configuração (credenciais inválidas, etc.)
   */
  static configuration(message: string, details?: any): PaymentError {
    return new PaymentError(message, {
      code: 'PAYMENT_CONFIG_ERROR',
      providerMessage: details?.message,
      retry: false
    });
  }

  /**
   * Erro de API (timeout, rate limit, etc.)
   */
  static api(message: string, details?: any): PaymentError {
    return new PaymentError(message, {
      code: 'PAYMENT_API_ERROR',
      httpStatus: details?.status,
      providerMessage: details?.message,
      retry: true
    });
  }

  /**
   * Erro de validação (dados inválidos, etc.)
   */
  static validation(message: string, details?: any): PaymentError {
    return new PaymentError(message, {
      code: 'PAYMENT_VALIDATION_ERROR',
      providerMessage: details?.message,
      retry: false
    });
  }

  /**
   * Erro de processamento (falha no processamento do pagamento)
   */
  static processing(message: string, details?: any): PaymentError {
    return new PaymentError(message, {
      code: 'PAYMENT_PROCESSING_ERROR',
      providerMessage: details?.message,
      retry: true
    });
  }

  /**
   * Erro de webhook (assinatura inválida, etc.)
   */
  static webhook(message: string, details?: any): PaymentError {
    return new PaymentError(message, {
      code: 'PAYMENT_WEBHOOK_ERROR',
      providerMessage: details?.message,
      retry: false
    });
  }
}