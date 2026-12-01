import { supabasePublic } from '@/integrations/supabase/publicClient';
import { 
  PaymentRequest, 
  PaymentResponse, 
  PaymentSettings, 
  PaymentStatus, 
  PaymentWebhookData 
} from '@/types/payment.types';

/**
 * Classe base para serviços de pagamento
 * Implementa funcionalidades comuns a todos os provedores de pagamento
 */
export abstract class PaymentService {
  protected provider: string;
  protected settings: PaymentSettings | null = null;
  protected maxRetries = 3;
  protected retryDelay = 1000; // ms

  constructor(provider: string) {
    this.provider = provider;
  }

  /**
   * Carrega as configurações de pagamento para um profissional
   * @param professionalId ID do profissional
   * @returns Configurações de pagamento ou null se não encontradas
   */
  async loadSettings(professionalId: string): Promise<PaymentSettings | null> {
    try {
      const { data, error } = await supabasePublic
        .from('payment_settings')
        .select('*')
        .eq('professional_id', professionalId)
        .eq('provider', this.provider)
        .eq('is_active', true)
        .single();

      if (error) {
        console.error(`Erro ao carregar configurações de ${this.provider}:`, error);
        return null;
      }

      this.settings = {
        id: data.id,
        professionalId: data.professional_id,
        provider: data.provider,
        accessToken: data.access_token,
        publicKey: data.public_key,
        webhookUrl: data.webhook_url,
        webhookSecret: data.webhook_secret,
        isActive: data.is_active,
        maxInstallments: data.max_installments,
        acceptsCreditCard: data.accepts_credit_card,
        acceptsPix: data.accepts_pix,
        acceptsBoleto: data.accepts_boleto,
        acceptsCash: data.accepts_cash ?? true,
        createdAt: data.created_at,
        updatedAt: data.updated_at
      } as PaymentSettings;
      return this.settings;
    } catch (error) {
      console.error(`Erro ao carregar configurações de ${this.provider}:`, error);
      return null;
    }
  }

  /**
   * Verifica se o serviço está configurado para o profissional
   * @param professionalId ID do profissional
   * @returns true se configurado, false caso contrário
   */
  async isConfigured(professionalId: string): Promise<boolean> {
    const settings = await this.loadSettings(professionalId);
    return !!settings;
  }

  /**
   * Cria um registro de pagamento no banco de dados
   * @param data Dados do pagamento
   * @returns ID do pagamento criado ou null em caso de erro
   */
  protected async createPaymentRecord(data: {
    appointmentId?: string;
    professionalId: string;
    amount: number;
    provider: string;
    paymentMethod?: string;
    installments?: number;
    paymentLink?: string;
    clientData: {
      name: string;
      email: string;
      phone: string;
    };
  }): Promise<string | null> {
    try {
      const { data: payment, error } = await supabasePublic
        .from('payments')
        .insert([{
          booking_id: data.appointmentId || null, // vincula ao appointment se fornecido
          professional_id: data.professionalId,
          provider: data.provider,
          amount: data.amount,
          payment_method: data.paymentMethod || null,
          installments: data.installments || 1,
          client_name: data.clientData.name,
          client_email: data.clientData.email,
          client_phone: data.clientData.phone,
          status: 'pending'
        }])
        .select('id')
        .single();

      if (error) {
        console.error('Erro ao criar registro de pagamento:', error);
        return null;
      }

      return payment.id;
    } catch (error) {
      console.error('Erro ao criar registro de pagamento:', error);
      return null;
    }
  }

  /**
   * Atualiza o status de um pagamento
   * @param paymentId ID do pagamento
   * @param status Novo status
   * @param externalPaymentId ID do pagamento no provedor externo
   * @param webhookData Dados do webhook
   * @returns true se atualizado com sucesso, false caso contrário
   */
  async updatePaymentStatus(
    paymentId: string,
    status: PaymentStatus,
    externalPaymentId?: string,
    webhookData?: any
  ): Promise<boolean> {
    try {
      const updateData: any = { status };
      
      if (externalPaymentId) {
        updateData.provider_payment_id = externalPaymentId;
      }
      
      // webhook_data não existe na tabela, ignorar
      
      const { error } = await supabasePublic
        .from('payments')
        .update(updateData)
        .eq('id', paymentId);

      if (error) {
        console.error('Erro ao atualizar status do pagamento:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Erro ao atualizar status do pagamento:', error);
      return false;
    }
  }

  /**
   * Registra um webhook recebido
   * @param webhookData Dados do webhook
   * @param processed Se o webhook foi processado com sucesso
   * @param errorMessage Mensagem de erro, se houver
   * @returns ID do registro de webhook ou null em caso de erro
   */
  async logWebhook(
    webhookData: any,
    processed: boolean = false,
    errorMessage?: string
  ): Promise<string | null> {
    try {
      const { data, error } = await supabasePublic
        .from('payment_webhooks')
        .insert([{
          provider: this.provider,
          webhook_data: webhookData,
          processed,
          error_message: errorMessage
        }])
        .select('id')
        .single();

      if (error) {
        console.error('Erro ao registrar webhook:', error);
        return null;
      }

      return data.id;
    } catch (error) {
      console.error('Erro ao registrar webhook:', error);
      return null;
    }
  }

  /**
   * Executa uma função com retry em caso de falha
   * @param fn Função a ser executada
   * @param retries Número de tentativas
   * @returns Resultado da função ou erro
   */
  protected async withRetry<T>(fn: () => Promise<T>, retries = this.maxRetries): Promise<T> {
    try {
      return await fn();
    } catch (error) {
      if (retries > 0) {
        console.log(`Tentativa falhou, tentando novamente. Restam ${retries} tentativas.`);
        await new Promise(resolve => setTimeout(resolve, this.retryDelay));
        return this.withRetry(fn, retries - 1);
      }
      throw error;
    }
  }

  /**
   * Cria um pagamento
   * Método abstrato que deve ser implementado pelos provedores específicos
   */
  abstract createPayment(request: PaymentRequest): Promise<PaymentResponse>;

  /**
   * Valida a assinatura de um webhook
   * Método abstrato que deve ser implementado pelos provedores específicos
   */
  abstract validateWebhook(signature: string, payload: string): boolean;

  /**
   * Processa os dados de um webhook
   * Método abstrato que deve ser implementado pelos provedores específicos
   */
  abstract processWebhookData(data: any): PaymentWebhookData;

  /**
   * Obtém o status de um pagamento
   * Método abstrato que deve ser implementado pelos provedores específicos
   */
  abstract getPaymentStatus(externalPaymentId: string): Promise<PaymentStatus>;
}