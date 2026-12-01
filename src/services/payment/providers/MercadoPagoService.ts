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
 * MercadoPagoService — delega a criação de pagamento para a Edge Function
 * mercadopago-payment, que mantém o Access Token seguro no backend.
 * O frontend nunca toca no AT.
 */
export class MercadoPagoService extends PaymentService {
  constructor() {
    super('mercadopago');
  }

  async createPayment(request: PaymentRequest): Promise<PaymentResponse> {
    try {
      // Garante que as settings estão carregadas (para verificar se está configurado)
      if (!this.settings) {
        const settings = await this.loadSettings(request.professionalId);
        if (!settings) {
          throw PaymentError.configuration('Configurações do Mercado Pago não encontradas');
        }
      }

      // Chama a Edge Function — AT fica no backend, nunca no bundle
      const res = await fetch(
        `${SUPABASE_URL}/functions/v1/mercadopago-payment`,
        {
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
            installments: request.installments || 1,
            clientName: request.clientData.name,
            clientEmail: request.clientData.email,
            clientPhone: request.clientData.phone,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok || !data.success) {
        console.error('❌ Erro na Edge Function mercadopago-payment:', data);
        throw PaymentError.api(data.error || 'Erro ao criar pagamento', data);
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
      throw PaymentError.processing('Erro ao processar pagamento no Mercado Pago', {
        message: (error as Error).message,
      });
    }
  }

  validateWebhook(signature: string, payload: string): boolean {
    // Validação feita na Edge Function mercadopago-webhook
    return true;
  }

  processWebhookData(data: any): PaymentWebhookData {
    const paymentId = data.data?.id;
    if (!paymentId) {
      throw PaymentError.webhook('ID do pagamento não encontrado no webhook');
    }
    return {
      externalPaymentId: String(paymentId),
      status: 'pending',
      rawData: data,
    };
  }

  async getPaymentStatus(externalPaymentId: string): Promise<PaymentStatus> {
    // Consulta via Edge Function para não expor AT no browser
    // Por ora, o polling usa Supabase diretamente (tabela payments)
    // Este método é usado internamente se necessário
    throw PaymentError.api('getPaymentStatus deve ser chamado via webhook ou polling no banco');
  }
}
