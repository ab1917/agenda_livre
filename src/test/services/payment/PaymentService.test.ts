import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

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

import { PaymentService } from '@/services/payment/PaymentService';
import { PaymentRequest, PaymentResponse, PaymentStatus, PaymentWebhookData } from '@/types/payment.types';

// Implementação concreta para testes
class TestPaymentService extends PaymentService {
  constructor() {
    super('test');
  }

  async createPayment(request: PaymentRequest): Promise<PaymentResponse> {
    return {
      success: true,
      paymentId: 'test-payment-id',
      paymentLink: 'https://test.com/payment'
    };
  }

  validateWebhook(signature: string, payload: string): boolean {
    return signature === 'valid-signature';
  }

  processWebhookData(data: any): PaymentWebhookData {
    return {
      externalPaymentId: data.id,
      status: 'paid',
      rawData: data
    };
  }

  async getPaymentStatus(externalPaymentId: string): Promise<PaymentStatus> {
    return 'paid';
  }
}

describe('PaymentService', () => {
  let paymentService: TestPaymentService;

  beforeEach(() => {
    paymentService = new TestPaymentService();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('loadSettings', () => {
    it('should load payment settings successfully', async () => {
      const mockSettings = {
        id: '1',
        professional_id: 'prof-1',
        provider: 'test',
        accessToken: 'token-123',
        is_active: true
      };

      const mockSingle = vi.fn().mockResolvedValue({
        data: mockSettings,
        error: null
      });

      mockSupabaseClient.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                single: mockSingle
              })
            })
          })
        })
      });

      const result = await paymentService.loadSettings('prof-1');

      expect(result).toEqual(mockSettings);
      expect(mockSupabaseClient.from).toHaveBeenCalledWith('payment_settings');
    });

    it('should return null when settings not found', async () => {
      const mockSingle = vi.fn().mockResolvedValue({
        data: null,
        error: { message: 'Not found' }
      });

      mockSupabaseClient.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                single: mockSingle
              })
            })
          })
        })
      });

      const result = await paymentService.loadSettings('prof-1');

      expect(result).toBeNull();
    });
  });

  describe('isConfigured', () => {
    it('should return true when settings exist', async () => {
      const mockSettings = {
        id: '1',
        professional_id: 'prof-1',
        provider: 'test',
        accessToken: 'token-123',
        is_active: true
      };

      const mockSingle = vi.fn().mockResolvedValue({
        data: mockSettings,
        error: null
      });

      mockSupabaseClient.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                single: mockSingle
              })
            })
          })
        })
      });

      const result = await paymentService.isConfigured('prof-1');

      expect(result).toBe(true);
    });

    it('should return false when settings do not exist', async () => {
      const mockSingle = vi.fn().mockResolvedValue({
        data: null,
        error: { message: 'Not found' }
      });

      mockSupabaseClient.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                single: mockSingle
              })
            })
          })
        })
      });

      const result = await paymentService.isConfigured('prof-1');

      expect(result).toBe(false);
    });
  });

  describe('updatePaymentStatus', () => {
    it('should update payment status successfully', async () => {
      const mockEq = vi.fn().mockResolvedValue({
        error: null
      });

      mockSupabaseClient.from.mockReturnValue({
        update: vi.fn().mockReturnValue({
          eq: mockEq
        })
      });

      const result = await paymentService.updatePaymentStatus(
        'payment-1',
        'paid',
        'external-123',
        { test: 'data' }
      );

      expect(result).toBe(true);
      expect(mockSupabaseClient.from).toHaveBeenCalledWith('payments');
    });

    it('should return false when update fails', async () => {
      const mockEq = vi.fn().mockResolvedValue({
        error: { message: 'Update failed' }
      });

      mockSupabaseClient.from.mockReturnValue({
        update: vi.fn().mockReturnValue({
          eq: mockEq
        })
      });

      const result = await paymentService.updatePaymentStatus('payment-1', 'paid');

      expect(result).toBe(false);
    });
  });

  describe('withRetry', () => {
    it('should execute function successfully on first try', async () => {
      const mockFn = vi.fn().mockResolvedValue('success');

      const result = await (paymentService as any).withRetry(mockFn);

      expect(result).toBe('success');
      expect(mockFn).toHaveBeenCalledTimes(1);
    });

    it('should retry on failure and eventually succeed', async () => {
      const mockFn = vi.fn()
        .mockRejectedValueOnce(new Error('First failure'))
        .mockRejectedValueOnce(new Error('Second failure'))
        .mockResolvedValue('success');

      const result = await (paymentService as any).withRetry(mockFn);

      expect(result).toBe('success');
      expect(mockFn).toHaveBeenCalledTimes(3);
    });

    it('should throw error after max retries', async () => {
      const mockFn = vi.fn().mockRejectedValue(new Error('Persistent failure'));

      await expect((paymentService as any).withRetry(mockFn)).rejects.toThrow('Persistent failure');
      expect(mockFn).toHaveBeenCalledTimes(4); // 1 initial + 3 retries
    });
  });

  describe('abstract methods', () => {
    it('should implement createPayment', async () => {
      const request: PaymentRequest = {
        professionalId: 'prof-1',
        amount: 100,
        description: 'Test payment',
        clientData: {
          name: 'Test Client',
          email: 'test@example.com',
          phone: '11999999999'
        }
      };

      const result = await paymentService.createPayment(request);

      expect(result.success).toBe(true);
      expect(result.paymentId).toBe('test-payment-id');
      expect(result.paymentLink).toBe('https://test.com/payment');
    });

    it('should implement validateWebhook', () => {
      expect(paymentService.validateWebhook('valid-signature', 'payload')).toBe(true);
      expect(paymentService.validateWebhook('invalid-signature', 'payload')).toBe(false);
    });

    it('should implement processWebhookData', () => {
      const webhookData = { id: 'external-123', status: 'paid' };
      const result = paymentService.processWebhookData(webhookData);

      expect(result.externalPaymentId).toBe('external-123');
      expect(result.status).toBe('paid');
      expect(result.rawData).toEqual(webhookData);
    });

    it('should implement getPaymentStatus', async () => {
      const result = await paymentService.getPaymentStatus('external-123');
      expect(result).toBe('paid');
    });
  });
});