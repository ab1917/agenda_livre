import { supabase } from '../lib/supabase';

export interface PaymentSettings {
  id: string;
  professional_id: string;
  provider: 'mercadopago' | 'pagseguro' | 'stripe';
  access_token: string;
  webhook_url?: string;
  webhook_secret?: string;
  is_active: boolean;
  max_installments?: number;
  accepts_credit_card?: boolean;
  accepts_pix?: boolean;
  accepts_boleto?: boolean;
}

export interface PaymentData {
  professionalId: string;
  amount: number;
  description: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  bookingId?: string;
  paymentMethod: string;
  installments?: number;
}

export interface PaymentResult {
  success: boolean;
  paymentId?: string;
  status?: string;
  provider?: string;
  error?: string;
  paymentUrl?: string;
  qrCode?: string;
  qrCodeText?: string;
  clientSecret?: string;
  checkoutSessionId?: string;
  expirationDate?: string;
  providerData?: any;
}



class PaymentService {
  /**
   * Busca as configurações de pagamento de um profissional
   */
  async getPaymentSettings(professionalId: string): Promise<PaymentSettings[]> {
    try {
      // Dados simulados para comercialsafetybr79combr
      if (professionalId === 'comercial-safetybr79-id') {
        console.log('✅ Simulando configurações de pagamento para comercialsafetybr79combr');
        
        const simulatedSettings: PaymentSettings[] = [
          {
            id: 'payment-setting-mp-1',
            professional_id: 'comercial-safetybr79-id',
            provider: 'mercadopago',
            access_token: 'TEST-1234567890-mercadopago-token',

            webhook_url: 'https://dxurcwpunwrzispdckdh.supabase.co/functions/v1/mercadopago-webhook',
            is_active: true,
            max_installments: 12,
            accepts_credit_card: true,
            accepts_pix: true,
            accepts_boleto: false
          },
          {
            id: 'payment-setting-pag-1',
            professional_id: 'comercial-safetybr79-id',
            provider: 'pagseguro',
            access_token: 'TEST-1234567890-pagseguro-token',

            webhook_url: 'https://dxurcwpunwrzispdckdh.supabase.co/functions/v1/pagseguro-webhook',
            is_active: false,
            max_installments: 10,
            accepts_credit_card: true,
            accepts_pix: true,
            accepts_boleto: true
          }
        ];
        
        return simulatedSettings;
      }
      
      const { data, error } = await supabase
        .from('payment_settings')
        .select('*')
        .eq('professional_id', professionalId);

      if (error) {
        console.error('Erro ao buscar configurações de pagamento:', error);
        throw new Error(error.message);
      }

      console.log('🔍 Dados brutos do Supabase:', data);
      console.log('🔍 Primeiro item (raw):', JSON.stringify(data?.[0], null, 2));

      return (data || []) as PaymentSettings[];
    } catch (error) {
      console.error('Erro no getPaymentSettings:', error);
      throw error;
    }
  }

  /**
   * Salva ou atualiza configurações de pagamento
   */
  async savePaymentSettings(settings: Omit<PaymentSettings, 'id' | 'created_at' | 'updated_at'>): Promise<void> {
    try {
      const { error } = await supabase
        .from('payment_settings')
        .upsert({
          professional_id: settings.professional_id,
          provider: settings.provider,
          access_token: settings.access_token,

          webhook_url: settings.webhook_url,
          webhook_secret: settings.webhook_secret,
          is_active: settings.is_active,
          max_installments: settings.max_installments,
          accepts_credit_card: settings.accepts_credit_card,
          accepts_pix: settings.accepts_pix,
          accepts_boleto: settings.accepts_boleto
        }, {
          onConflict: 'professional_id,provider'
        });

      if (error) {
        console.error('Erro ao salvar configurações:', error);
        throw new Error(error.message);
      }
    } catch (error) {
      console.error('Erro no savePaymentSettings:', error);
      throw error;
    }
  }

  /**
   * Processa um pagamento usando o provedor configurado
   */
  async processPayment(paymentData: PaymentData): Promise<PaymentResult> {
    try {
      // Buscar configurações de pagamento ativas do profissional
      const settings = await this.getPaymentSettings(paymentData.professionalId);
      console.log('🔍 Settings encontradas:', settings);
      console.log('🔍 Verificando provedores ativos...');
      
      settings.forEach((setting, index) => {
        console.log(`🔍 Provedor ${index + 1}:`, {
          provider: setting.provider,
          is_active: setting.is_active,
          type_of_is_active: typeof setting.is_active
        });
      });
      
      // Verificação mais robusta para is_active (pode vir como boolean, string 't'/'f', ou number 1/0)
      const activeProvider = settings.find(s => {
        const isActive = s.is_active;
        // Tratar diferentes tipos de valores para is_active
        if (typeof isActive === 'boolean') {
          return isActive;
        }
        if (typeof isActive === 'string') {
          return isActive === 't' || isActive === 'true' || isActive === '1';
        }
        if (typeof isActive === 'number') {
          return isActive === 1;
        }
        return false;
      });
      console.log('🔍 Provedor ativo encontrado:', activeProvider);
      
      if (!activeProvider) {
        throw new Error('Nenhum provedor de pagamento ativo encontrado');
      }

      // Delegar para o handler específico do provedor usando Edge Functions
      switch (activeProvider.provider) {
        case 'mercadopago':
          return await this.callPaymentEdgeFunction('mercadopago-payment', paymentData);
        case 'pagseguro':
          return await this.callPaymentEdgeFunction('pagseguro-payment', paymentData);
        case 'stripe':
          return await this.callPaymentEdgeFunction('stripe-payment', paymentData);
        default:
          throw new Error(`Provedor não suportado: ${activeProvider.provider}`);
      }
    } catch (error) {
      console.error('Erro ao processar pagamento:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      };
    }
  }

  /**
   * Verifica o status de um pagamento
   */
  async checkPaymentStatus(paymentId: string, provider: string): Promise<PaymentResult> {
    try {
      // Buscar pagamento no banco de dados
      const { data: payment, error } = await supabase
        .from('payments')
        .select('*')
        .eq('provider_payment_id', paymentId)
        .eq('provider', provider)
        .single();

      if (error || !payment) {
        throw new Error('Pagamento não encontrado');
      }

      return {
        success: true,
        paymentId: payment.provider_payment_id,
        status: payment.status,
        provider: payment.provider,
        amount: payment.amount,
        providerData: payment.provider_data
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      };
    }
  }

  /**
   * Listar pagamentos de um profissional
   */
  async getPaymentHistory(professionalId: string, limit: number = 50): Promise<any[]> {
    try {
      const { data, error } = await supabase
        .from('payments')
        .select('*')
        .eq('professional_id', professionalId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        throw new Error(error.message);
      }

      return data || [];
    } catch (error) {
      console.error('Erro ao buscar histórico de pagamentos:', error);
      return [];
    }
  }

  /**
   * Cancelar pagamento (se suportado pelo provedor)
   */
  async cancelPayment(paymentId: string, provider: string): Promise<PaymentResult> {
    try {
      // Buscar configurações do provedor
      const { data: payment, error: paymentError } = await supabase
        .from('payments')
        .select('*, payment_settings!inner(*)')
        .eq('provider_payment_id', paymentId)
        .eq('provider', provider)
        .single();

      if (paymentError || !payment) {
        throw new Error('Pagamento não encontrado');
      }

      // Implementar cancelamento específico por provedor
      switch (provider) {
        case 'mercadopago':
          // Mercado Pago permite cancelamento via API
          return await this.cancelMercadoPagoPayment(paymentId, payment.payment_settings.access_token);
        case 'stripe':
          // Stripe permite cancelamento de Payment Intents
          return await this.cancelStripePayment(paymentId, payment.payment_settings.access_token);
        default:
          throw new Error(`Cancelamento não suportado para ${provider}`);
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      };
    }
  }

  private async cancelMercadoPagoPayment(paymentId: string, accessToken: string): Promise<PaymentResult> {
    try {
      const response = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: 'cancelled' })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Erro ao cancelar pagamento');
      }

      // Atualizar status no banco
      await supabase
        .from('payments')
        .update({ status: 'cancelled', updated_at: new Date().toISOString() })
        .eq('provider_payment_id', paymentId);

      return {
        success: true,
        paymentId,
        status: 'cancelled',
        provider: 'mercadopago'
      };
    } catch (error) {
      throw error;
    }
  }

  private async cancelStripePayment(paymentId: string, accessToken: string): Promise<PaymentResult> {
    try {
      const response = await fetch(`https://api.stripe.com/v1/payment_intents/${paymentId}/cancel`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error?.message || 'Erro ao cancelar pagamento');
      }

      // Atualizar status no banco
      await supabase
        .from('payments')
        .update({ status: 'cancelled', updated_at: new Date().toISOString() })
        .eq('provider_payment_id', paymentId);

      return {
        success: true,
        paymentId,
        status: 'cancelled',
        provider: 'stripe'
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Método genérico para chamar Edge Functions de pagamento
   */
  private async callPaymentEdgeFunction(functionName: string, paymentData: PaymentData): Promise<PaymentResult> {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error('Usuário não autenticado');
      }

      const { data, error } = await supabase.functions.invoke(functionName, {
        body: paymentData,
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (error) {
        throw new Error(error.message);
      }

      return data;
    } catch (error) {
      throw new Error(`Erro na Edge Function ${functionName}: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
    }
  }
}

export const paymentService = new PaymentService();
