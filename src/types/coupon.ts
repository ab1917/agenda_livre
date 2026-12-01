export interface ServiceCoupon {
  id: string;
  service_id: string;
  professional_id: string;
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_amount?: number;
  max_discount?: number;
  valid_days?: number[]; // Array de dias da semana (0=domingo, 1=segunda, etc.)
  payment_method: 'cash' | 'online' | 'both';
  usage_limit?: number;
  usage_count: number;
  is_active: boolean;
  expires_at?: string;
  created_at: string;
  updated_at: string;
}

export interface CouponUsage {
  id: string;
  coupon_id: string;
  appointment_id: string;
  original_price: number;
  discount_amount: number;
  final_price: number;
  used_at: string;
}

export interface CouponValidationResult {
  is_valid: boolean;
  coupon_id?: string;
  discount_type?: 'percentage' | 'fixed';
  discount_value?: number;
  max_discount?: number;
  error_message?: string;
  payment_method_restriction?: boolean; // Indica se o cupom tem restrição de método de pagamento
}

export interface CouponApplicationResult {
  success: boolean;
  discount_amount: number;
  final_price: number;
  error_message?: string;
}

export interface CreateCouponData {
  service_id: string;
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_amount?: number;
  max_discount?: number;
  valid_days?: number[];
  payment_method: 'cash' | 'online' | 'both';
  usage_limit?: number;
  expires_at?: string;
}

export const DAYS_OF_WEEK = {
  0: 'Domingo',
  1: 'Segunda-feira',
  2: 'Terça-feira',
  3: 'Quarta-feira',
  4: 'Quinta-feira',
  5: 'Sexta-feira',
  6: 'Sábado'
} as const;

export const PAYMENT_METHODS = {
  cash: 'Pagamento no Local',
  online: 'Pagamento Online',
  both: 'Ambos'
} as const;

export const DISCOUNT_TYPES = {
  percentage: 'Percentual (%)',
  fixed: 'Valor Fixo (R$)'
} as const;