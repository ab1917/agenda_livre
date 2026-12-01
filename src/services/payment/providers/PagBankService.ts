import { PaymentService } from '../PaymentService';
import { PaymentError } from '../PaymentError';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '@/config/supabase';
import {
  PaymentRequest,
  PaymentResponse,
  PaymentStatus,
  PaymentWebhookData,
} from '@/types/payment.types';

/**
 * PagBankService — delega criação de pagamento para a Edge Function pagbank-payment.
 * O token nunca fica exposto no frontend.
 */
export class PagBankService extends PaymentService {
  constructor() {
    super('pagbank');
  }

  async createPayment(request: PaymentRequest): Promise<PaymentResponse> {
    try {
      if (!this.settings) {
        const settings = await this.loadSettings(request.professionalId);
        if (!settings) {
          throw PaymentError.configuration('Configurações do PagBank não encontradas');
        }
      }

      const res = await fetch(`${SUPABASE_URL}/functions/v1/pagbank-payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          professionalId: request.professionalId,
          appointmentId: request.appointmentId || '',
          amount: request.amount,
          description: request.description,
          paymentMethod: request.paymentMethod,
          clientName: request.clientData.name,
          clientEmail: request.clientData.email,
          clientPhone: request.clientData.phone,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw PaymentError.api(data.error || 'Erro ao criar pagamento no PagBank', data);
      }

      return {
        success: true,
        paymentId: data.paymentId,
        paymentLink: data.paymentLink || null,
        qrCode: data.qrCode || null,
        qrCodeText: data.qrCodeText || null,
      };
    } catch (error) {
      if (error instanceof PaymentError) throw error;
      throw PaymentError.processing('Erro ao processar pagamento no PagBank', {
        message: (error as Error).message,
      });
    }
  }

  validateWebhook(_signature: string, _payload: string): boolean {
    return true;
  }

  processWebhookData(data: any): PaymentWebhookData {
    const referenceId = data.reference_id || data.charges?.[0]?.reference_id;
    if (!referenceId) {
      throw PaymentError.webhook('reference_id não encontrado no webhook PagBank');
    }
    return {
      externalPaymentId: referenceId,
      status: 'pending',
      rawData: data,
    };
  }

  async getPaymentStatus(_externalPaymentId: string): Promise<PaymentStatus> {
    throw PaymentError.api('getPaymentStatus deve ser consultado via banco de dados');
  }
}
