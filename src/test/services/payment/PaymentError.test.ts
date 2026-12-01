import { describe, it, expect } from 'vitest';
import { PaymentError } from '@/services/payment/PaymentError';

describe('PaymentError', () => {
  describe('constructor', () => {
    it('should create error with all properties', () => {
      const error = new PaymentError('Test error message', {
        code: 'TEST_ERROR',
        httpStatus: 400,
        providerMessage: 'Provider error message',
        retry: true
      });

      expect(error.message).toBe('Test error message');
      expect(error.name).toBe('PaymentError');
      expect(error.code).toBe('TEST_ERROR');
      expect(error.httpStatus).toBe(400);
      expect(error.providerMessage).toBe('Provider error message');
      expect(error.retry).toBe(true);
      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(PaymentError);
    });

    it('should create error with minimal properties', () => {
      const error = new PaymentError('Minimal error', {
        code: 'MINIMAL_ERROR'
      });

      expect(error.message).toBe('Minimal error');
      expect(error.code).toBe('MINIMAL_ERROR');
      expect(error.httpStatus).toBeUndefined();
      expect(error.providerMessage).toBeUndefined();
      expect(error.retry).toBe(false);
    });
  });

  describe('configuration', () => {
    it('should create configuration error', () => {
      const error = PaymentError.configuration('Invalid credentials');

      expect(error.message).toBe('Invalid credentials');
      expect(error.code).toBe('PAYMENT_CONFIG_ERROR');
      expect(error.retry).toBe(false);
      expect(error.httpStatus).toBeUndefined();
      expect(error.providerMessage).toBeUndefined();
    });

    it('should create configuration error with details', () => {
      const details = { message: 'Token expired' };
      const error = PaymentError.configuration('Invalid token', details);

      expect(error.message).toBe('Invalid token');
      expect(error.code).toBe('PAYMENT_CONFIG_ERROR');
      expect(error.providerMessage).toBe('Token expired');
      expect(error.retry).toBe(false);
    });
  });

  describe('api', () => {
    it('should create API error', () => {
      const error = PaymentError.api('API request failed');

      expect(error.message).toBe('API request failed');
      expect(error.code).toBe('PAYMENT_API_ERROR');
      expect(error.retry).toBe(true);
      expect(error.httpStatus).toBeUndefined();
      expect(error.providerMessage).toBeUndefined();
    });

    it('should create API error with details', () => {
      const details = { status: 500, message: 'Internal server error' };
      const error = PaymentError.api('Server error', details);

      expect(error.message).toBe('Server error');
      expect(error.code).toBe('PAYMENT_API_ERROR');
      expect(error.httpStatus).toBe(500);
      expect(error.providerMessage).toBe('Internal server error');
      expect(error.retry).toBe(true);
    });
  });

  describe('validation', () => {
    it('should create validation error', () => {
      const error = PaymentError.validation('Invalid payment data');

      expect(error.message).toBe('Invalid payment data');
      expect(error.code).toBe('PAYMENT_VALIDATION_ERROR');
      expect(error.retry).toBe(false);
      expect(error.httpStatus).toBeUndefined();
      expect(error.providerMessage).toBeUndefined();
    });

    it('should create validation error with details', () => {
      const details = { message: 'Amount must be positive' };
      const error = PaymentError.validation('Invalid amount', details);

      expect(error.message).toBe('Invalid amount');
      expect(error.code).toBe('PAYMENT_VALIDATION_ERROR');
      expect(error.providerMessage).toBe('Amount must be positive');
      expect(error.retry).toBe(false);
    });
  });

  describe('processing', () => {
    it('should create processing error', () => {
      const error = PaymentError.processing('Payment processing failed');

      expect(error.message).toBe('Payment processing failed');
      expect(error.code).toBe('PAYMENT_PROCESSING_ERROR');
      expect(error.retry).toBe(true);
      expect(error.httpStatus).toBeUndefined();
      expect(error.providerMessage).toBeUndefined();
    });

    it('should create processing error with details', () => {
      const details = { message: 'Insufficient funds' };
      const error = PaymentError.processing('Card declined', details);

      expect(error.message).toBe('Card declined');
      expect(error.code).toBe('PAYMENT_PROCESSING_ERROR');
      expect(error.providerMessage).toBe('Insufficient funds');
      expect(error.retry).toBe(true);
    });
  });

  describe('webhook', () => {
    it('should create webhook error', () => {
      const error = PaymentError.webhook('Invalid webhook signature');

      expect(error.message).toBe('Invalid webhook signature');
      expect(error.code).toBe('PAYMENT_WEBHOOK_ERROR');
      expect(error.retry).toBe(false);
      expect(error.httpStatus).toBeUndefined();
      expect(error.providerMessage).toBeUndefined();
    });

    it('should create webhook error with details', () => {
      const details = { message: 'Signature mismatch' };
      const error = PaymentError.webhook('Webhook validation failed', details);

      expect(error.message).toBe('Webhook validation failed');
      expect(error.code).toBe('PAYMENT_WEBHOOK_ERROR');
      expect(error.providerMessage).toBe('Signature mismatch');
      expect(error.retry).toBe(false);
    });
  });

  describe('error inheritance', () => {
    it('should be instance of Error', () => {
      const error = PaymentError.configuration('Test error');
      
      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(PaymentError);
    });

    it('should have proper error name', () => {
      const error = PaymentError.api('Test error');
      
      expect(error.name).toBe('PaymentError');
    });

    it('should be catchable as Error', () => {
      const throwError = () => {
        throw PaymentError.validation('Test validation error');
      };

      expect(throwError).toThrow(Error);
      expect(throwError).toThrow(PaymentError);
      expect(throwError).toThrow('Test validation error');
    });
  });

  describe('error properties', () => {
    it('should maintain all properties when caught and re-thrown', () => {
      let caughtError: PaymentError | null = null;

      try {
        throw PaymentError.api('API error', { status: 429, message: 'Rate limit exceeded' });
      } catch (error) {
        caughtError = error as PaymentError;
      }

      expect(caughtError).not.toBeNull();
      expect(caughtError!.message).toBe('API error');
      expect(caughtError!.code).toBe('PAYMENT_API_ERROR');
      expect(caughtError!.httpStatus).toBe(429);
      expect(caughtError!.providerMessage).toBe('Rate limit exceeded');
      expect(caughtError!.retry).toBe(true);
    });

    it('should handle undefined details gracefully', () => {
      const error = PaymentError.configuration('Config error', undefined);

      expect(error.message).toBe('Config error');
      expect(error.code).toBe('PAYMENT_CONFIG_ERROR');
      expect(error.providerMessage).toBeUndefined();
      expect(error.retry).toBe(false);
    });

    it('should handle empty details object', () => {
      const error = PaymentError.processing('Processing error', {});

      expect(error.message).toBe('Processing error');
      expect(error.code).toBe('PAYMENT_PROCESSING_ERROR');
      expect(error.providerMessage).toBeUndefined();
      expect(error.retry).toBe(true);
    });
  });
});