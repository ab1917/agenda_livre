import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock do fetch global
const mockFetch = vi.fn();
global.fetch = mockFetch;

// Mock do Supabase usando vi.hoisted
const mockSupabaseClient = vi.hoisted(() => ({
  from: vi.fn(() => ({
    select: vi.fn(() => ({
      eq: vi.fn(() => ({
        eq: vi.fn(() => ({
          eq: vi.fn(() => ({
            single: vi.fn()
          }))
        }))
      }))
    })),
    insert: vi.fn(() => ({
      select: vi.fn(() => ({
        single: vi.fn()
      }))
    })),
    update: vi.fn(() => ({
      eq: vi.fn()
    }))
  }))
}));

vi.mock('@/integrations/supabase/publicClient', () => ({
  supabasePublic: mockSupabaseClient
}));

// Mock do PaymentError usando vi.hoisted
const MockPaymentError = vi.hoisted(() => {
  return class MockPaymentError extends Error {
    code: string;
    httpStatus?: number;
    providerMessage?: string;
    retry?: boolean;

    constructor(message: string, options: any = {}) {
      super(message);
      this.name = 'PaymentError';
      this.code = options.code || 'MOCK_ERROR';
      this.httpStatus = options.httpStatus;
      this.providerMessage = options.providerMessage;
      this.retry = options.retry || false;
    }

    static configuration(message: string, details?: any): MockPaymentError {
      return new MockPaymentError(`Configuration: ${message}`, {
        code: 'PAYMENT_CONFIG_ERROR',
        providerMessage: details?.message,
        retry: false
      });
    }

    static api(message: string, details?: any): MockPaymentError {
      return new MockPaymentError(`API: ${message}`, {
        code: 'PAYMENT_API_ERROR',
        httpStatus: details?.status,
        providerMessage: details?.message,
        retry: true
      });
    }

    static validation(message: string, details?: any): MockPaymentError {
      return new MockPaymentError(`Validation: ${message}`, {
        code: 'PAYMENT_VALIDATION_ERROR',
        providerMessage: details?.message,
        retry: false
      });
    }

    static processing(message: string, details?: any): MockPaymentError {
      return new MockPaymentError(`Processing: ${message}`, {
        code: 'PAYMENT_PROCESSING_ERROR',
        providerMessage: details?.message,
        retry: true
      });
    }

    static webhook(message: string, details?: any): MockPaymentError {
      return new MockPaymentError(`Webhook: ${message}`, {
        code: 'PAYMENT_WEBHOOK_ERROR',
        providerMessage: details?.message,
        retry: false
      });
    }
  };
});

vi.mock('@/services/payment/PaymentError', () => ({
  PaymentError: MockPaymentError
}));

import { MercadoPagoService } from '@/services/payment/providers/MercadoPagoService';
import { PaymentRequest } from '@/types/payment.types';

describe('MercadoPagoService', () => {
  let mercadoPagoService: MercadoPagoService;
  const mockSettings = {
    id: '1',
    professional_id: 'prof-1',
    provider: 'mercadopago',
    accessToken: 'TEST-123456789',
    is_active: true
  };

  beforeEach(() => {
    mercadoPagoService = new MercadoPagoService();
    vi.clearAllMocks();
    
    // Mock environment variable
    process.env.SUPABASE_URL = 'https://test.supabase.co';
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('createPayment', () => {
    const mockRequest: PaymentRequest = {
      professionalId: 'prof-1',
      amount: 100,
      description: 'Test payment',
      clientData: {
        name: 'João Silva',
        email: 'joao@example.com',
        phone: '11999999999'
      },
      paymentMethod: 'pix',
      appointmentId: 'appointment-1'
    };

    beforeEach(() => {
      // Mock loadSettings
      const mockSingle = vi.fn().mockResolvedValue({
        data: mockSettings,
        error: null
      });

      mockSupabaseClient.from.mockImplementation((table) => {
        if (table === 'payment_settings') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  eq: vi.fn().mockReturnValue({
                    single: mockSingle
                  })
                })
              })
            })
          };
        }
        
        if (table === 'payments') {
          return {
            insert: vi.fn().mockReturnValue({
              select: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({
                  data: { id: 'payment-123' },
                  error: null
                })
              })
            }),
            update: vi.fn().mockReturnValue({
              eq: vi.fn().mockResolvedValue({
                error: null
              })
            })
          };
        }

        return mockSupabaseClient.from();
      });
    });

    it('should create PIX payment successfully', async () => {
      const mockApiResponse = {
        id: 'mp-payment-123',
        point_of_interaction: {
          transaction_data: {
            qr_code_base64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==',
            qr_code: '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-426614174000'
          }
        }
      };

      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockApiResponse)
      });

      const result = await mercadoPagoService.createPayment(mockRequest);

      expect(result.success).toBe(true);
      expect(result.paymentId).toBe('payment-123');
      expect(result.qrCode).toBe('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==');
      expect(result.qrCodeText).toBe('00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-426614174000');

      // Verificar se a API foi chamada corretamente
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.mercadopago.com/v1/payments',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Authorization': 'Bearer TEST-123456789',
            'Content-Type': 'application/json'
          }),
          body: expect.stringContaining('"payment_method_id":"pix"')
        })
      );
    });

    it('should create credit card payment successfully', async () => {
      const creditCardRequest = { ...mockRequest, paymentMethod: 'credit_card', installments: 3 };
      const mockApiResponse = {
        id: 'mp-preference-123',
        init_point: 'https://www.mercadopago.com.br/checkout/v1/redirect?pref_id=mp-preference-123'
      };

      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockApiResponse)
      });

      const result = await mercadoPagoService.createPayment(creditCardRequest);

      expect(result.success).toBe(true);
      expect(result.paymentLink).toBe('https://www.mercadopago.com.br/checkout/v1/redirect?pref_id=mp-preference-123');

      // Verificar se a API foi chamada com endpoint de preferências
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.mercadopago.com/checkout/preferences',
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('"installments":3')
        })
      );
    });

    it('should handle API errors gracefully', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 400,
        statusText: 'Bad Request',
        json: () => Promise.resolve({
          message: 'Invalid payment data',
          error: 'bad_request'
        })
      });

      await expect(mercadoPagoService.createPayment(mockRequest))
        .rejects.toThrow('API: Erro na API do Mercado Pago: 400');
    });
  });

  describe('processWebhookData', () => {
    it('should process webhook data with payment ID', () => {
      const webhookData = {
        data: {
          id: 'mp-payment-123'
        },
        type: 'payment'
      };

      const result = mercadoPagoService.processWebhookData(webhookData);

      expect(result.externalPaymentId).toBe('mp-payment-123');
      expect(result.status).toBe('pending');
      expect(result.rawData).toEqual(webhookData);
    });

    it('should throw webhook error when payment ID is missing', () => {
      const invalidData = {
        type: 'payment'
      };

      expect(() => mercadoPagoService.processWebhookData(invalidData))
        .toThrow('Webhook: Erro ao processar dados do webhook Mercado Pago');
    });
  });

  describe('getPaymentStatus', () => {
    beforeEach(() => {
      // Mock settings for API calls
      (mercadoPagoService as any).settings = mockSettings;
    });

    it('should get approved status correctly', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          status: 'approved'
        })
      });

      const result = await mercadoPagoService.getPaymentStatus('mp-payment-123');

      expect(result).toBe('paid');
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.mercadopago.com/v1/payments/mp-payment-123',
        expect.objectContaining({
          method: 'GET',
          headers: expect.objectContaining({
            'Authorization': 'Bearer TEST-123456789'
          })
        })
      );
    });

    it('should get rejected status correctly', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          status: 'rejected'
        })
      });

      const result = await mercadoPagoService.getPaymentStatus('mp-payment-123');

      expect(result).toBe('cancelled');
    });

    it('should handle API errors', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 404,
        statusText: 'Not Found',
        json: () => Promise.resolve({})
      });

      await expect(mercadoPagoService.getPaymentStatus('invalid-payment'))
        .rejects.toThrow('API: Erro ao obter status do pagamento no Mercado Pago');
    });
  });

  describe('validateWebhook', () => {
    it('should return true (placeholder implementation)', () => {
      const result = mercadoPagoService.validateWebhook('signature', 'payload');
      expect(result).toBe(true);
    });
  });
});