/**
 * Tipos para o sistema de pagamento
 */

// Provedores de pagamento suportados
export type PaymentProvider = 'pagbank' | 'mercadopago';

// Status possíveis de pagamento
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded';

// Métodos de pagamento suportados
export type PaymentMethod = 'pix' | 'credit_card' | 'boleto' | 'cash' | 'other';

// Interface para configurações de pagamento
export interface PaymentSettings {
  id: string;
  professionalId: string;
  provider: PaymentProvider;
  accessToken: string;
  publicKey?: string;
  webhookUrl?: string;
  webhookSecret?: string;
  isActive: boolean;
  maxInstallments: number;
  acceptsCreditCard: boolean;
  acceptsPix: boolean;
  acceptsBoleto: boolean;
  acceptsCash: boolean;
  createdAt: string;
  updatedAt: string;
}

// Interface para pagamentos
export interface Payment {
  id: string;
  appointmentId?: string;
  professionalId: string;
  provider: PaymentProvider;
  externalPaymentId?: string;
  paymentLink?: string;
  amount: number;
  status: PaymentStatus;
  paymentMethod?: PaymentMethod;
  installments: number;
  webhookData?: any;
  createdAt: string;
  updatedAt: string;
}

// Interface para webhooks de pagamento
export interface PaymentWebhook {
  id: string;
  provider: PaymentProvider;
  webhookData: any;
  processed: boolean;
  errorMessage?: string;
  createdAt: string;
}

// Interface para requisição de pagamento
export interface PaymentRequest {
  appointmentId?: string;
  professionalId: string;
  amount: number;
  description: string;
  clientData: {
    name: string;
    email: string;
    phone: string;
  };
  paymentMethod?: PaymentMethod;
  installments?: number;
  redirectUrl?: string;
}

// Interface para resposta de pagamento
export interface PaymentResponse {
  success: boolean;
  paymentId?: string;
  paymentLink?: string;
  qrCode?: string; // Para PIX
  qrCodeText?: string; // Código PIX em texto
  expirationDate?: string;
  error?: string;
}

// Interface para dados de webhook processados
export interface PaymentWebhookData {
  externalPaymentId: string;
  status: PaymentStatus;
  paymentMethod?: PaymentMethod;
  paidAmount?: number;
  paidDate?: string;
  rawData: any;
}