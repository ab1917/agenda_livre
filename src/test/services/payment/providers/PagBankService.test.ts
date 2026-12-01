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

import { PagBankService } from '@/services/payment/providers/PagBankService';
import { PaymentRequest } from '@/types/payment.types';

describe('PagBankService', () => {
  let pagBankService: PagBankService;
  const mockSettings = {
    id: '1',
    professional_id: 'prof-1',
    provider: 'pagbank',
    accessToken: 'test-token-123',
    is_active: true
  };

  beforeEach(() => {
    pagBankService = new PagBankService();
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
        id: 'pagbank-payment-123',
        payment_response: {
          qr_codes: [{
            text: 'pix-qr-code-text',
            links: [{
              media: 'image/png',
              href: 'https://api.pagseguro.com/qr-code.png'
            }]
          }]
        }
      };

      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockApiResponse)
      });

      const result = await pagBankService.createPayment(mockRequest);

      expect(result.success).toBe(true);
      expect(result.paymentId).toBe('payment-123');
      expect(result.qrCode).toBe('https://api.pagseguro.com/qr-code.png');
      expect(result.qrCodeText).toBe('pix-qr-code-text');

      // Verificar se a API foi chamada corretamente
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.pagseguro.com/charges',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Authorization': 'Bearer test-token-123',
            'Content-Type': 'application/json',
            'x-api-version': '4.0'
          }),
          body: expect.stringContaining('"type":"PIX"')
        })
      );
    });

    it('should create boleto payment successfully', async () => {
      const boletoRequest = { ...mockRequest, paymentMethod: 'boleto' };
      const mockApiResponse = {
        id: 'pagbank-payment-123',
        payment_method: {
          boleto: {
            links: [{
              media: 'application/pdf',
              href: 'https://api.pagseguro.com/boleto.pdf'
            }]
          }
        }
      };

      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockApiResponse)
      });

      const result = await pagBankService.createPayment(boletoRequest);

      expect(result.success).toBe(true);
      expect(result.paymentLink).toBe('https://api.pagseguro.com/boleto.pdf');

      // Verificar se a API foi chamada com dados do boleto
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.pagseguro.com/charges',
        expect.objectContaining({
          body: expect.stringContaining('"type":"BOLETO"')
        })
      );
    });

    it('should handle API errors gracefully', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 400,
        statusText: 'Bad Request',
        json: () => Promise.resolve({
          error_messages: [{
            description: 'Invalid payment data'
          }]
        })
      });

      await expect(pagBankService.createPayment(mockRequest))
        .rejects.toThrow('API: Erro na API do PagBank: 400');
    });
  });

  describe('processWebhookData', () => {
    it('should process paid webhook data correctly', () => {
      const webhookData = {
        id: 'pagbank-payment-123',
        status: 'PAID',
        amount: {
          value: '10000' // 100.00 em centavos
        },
        payment_method: {
          type: 'PIX'
        },
        paid_at: '2024-01-15T10:30:00Z'
      };

      const result = pagBankService.processWebhookData(webhookData);

      expect(result.externalPaymentId).toBe('pagbank-payment-123');
      expect(result.status).toBe('paid');
      expect(result.paymentMethod).toBe('pix');
      expect(result.paidAmount).toBe(100);
      expect(result.paidDate).toBe('2024-01-15T10:30:00Z');
      expect(result.rawData).toEqual(webhookData);
    });

    it('should process cancelled webhook data correctly', () => {
      const webhookData = {
        id: 'pagbank-payment-123',
        status: 'CANCELED',
        payment_method: {
          type: 'CREDIT_CARD'
        }
      };

      const result = pagBankService.processWebhookData(webhookData);

      expect(result.status).toBe('cancelled');
      expect(result.paymentMethod).toBe('credit_card');
    });

    it('should handle unknown status as pending', () => {
      const webhookData = {
        id: 'pagbank-payment-123',
        status: 'UNKNOWN_STATUS'
      };

      const result = pagBankService.processWebhookData(webhookData);

      expect(result.status).toBe('pending');
    });
  });

  describe('getPaymentStatus', () => {
    beforeEach(() => {
      // Mock settings for API calls
      (pagBankService as any).settings = mockSettings;
    });

    it('should get paid status correctly', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          status: 'PAID'
        })
      });

      const result = await pagBankService.getPaymentStatus('pagbank-payment-123');

      expect(result).toBe('paid');
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.pagseguro.com/charges/pagbank-payment-123',
        expect.objectContaining({
          method: 'GET',
          headers: expect.objectContaining({
            'Authorization': 'Bearer test-token-123'
          })
        })
      );
    });

    it('should handle API errors', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 404,
        statusText: 'Not Found',
        json: () => Promise.resolve({})
      });

      await expect(pagBankService.getPaymentStatus('invalid-payment'))
        .rejects.toThrow('API: Erro ao obter status do pagamento no PagBank');
    });
  });

  describe('validateWebhook', () => {
    it('should return true (placeholder implementation)', () => {
      const result = pagBankService.validateWebhook('signature', 'payload');
      expect(result).toBe(true);
    });
  });
});