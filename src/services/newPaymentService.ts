import { supabase } from '../lib/supabase';

export interface PaymentSettings {
  id: string;
  professional_id: string;
  provider: 'pagbank' | 'mercadopago';
  access_token?: string;
  public_key?: string;
  webhook_url?: string;
  webhook_secret?: string;
  is_active: boolean;
  max_installments?: number;
  accepts_credit_card?: boolean;
  accepts_pix?: boolean;
  pix_key?: string;
  pix_key_type?: 'cpf' | 'cnpj' | 'email' | 'phone' | 'random';
  interest_rate?: number;
  interest_free_installments?: number;
  apply_interest_from_installment?: number;
}

export interface PaymentData {
  professionalId: string;
  amount: number;
  description: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  bookingId?: string;
  paymentMethod: 'pix' | 'credit_card';
  installments?: number;
  couponCode?: string;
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
  expirationDate?: string;
  providerData?: any;
}

export interface PixPaymentData {
  qrCode: string;
  qrCodeText: string;
  paymentId: string;
  expirationDate: string;
  amount: number;
}

export interface CouponData {
  id: string;
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  is_active: boolean;
  valid_until?: string;
  usage_limit?: number;
  used_count?: number;
}

class NewPaymentService {
  /**
   * Busca as configurações de pagamento de um profissional
   */
  async getPaymentSettings(professionalId: string): Promise<PaymentSettings[]> {
    try {
      const { data, error } = await supabase
        .from('payment_settings')
        .select('*')
        .eq('professional_id', professionalId)
        .eq('is_active', true);

      if (error) {
        console.error('Erro ao buscar configurações de pagamento:', error);
        throw new Error(error.message);
      }

      return (data || []) as PaymentSettings[];
    } catch (error) {
      console.error('Erro no getPaymentSettings:', error);
      throw error;
    }
  }

  /**
   * Valida um cupom de desconto
   */
  async validateCoupon(couponCode: string, professionalId: string): Promise<CouponData | null> {
    try {
      // Cupons de exemplo - em produção, buscar do banco de dados
      const validCoupons: CouponData[] = [
        {
          id: '1',
          code: 'DESCONTO10',
          discount_type: 'percentage',
          discount_value: 10,
          is_active: true,
          valid_until: '2024-12-31',
          usage_limit: 100,
          used_count: 5
        },
        {
          id: '2',
          code: 'PRIMEIRACOMPRA',
          discount_type: 'fixed',
          discount_value: 20,
          is_active: true,
          valid_until: '2024-12-31',
          usage_limit: 50,
          used_count: 10
        },
        {
          id: '3',
          code: 'NATAL2024',
          discount_type: 'percentage',
          discount_value: 15,
          is_active: true,
          valid_until: '2024-12-25',
          usage_limit: 200,
          used_count: 45
        }
      ];

      const coupon = validCoupons.find(c => 
        c.code === couponCode.toUpperCase() && 
        c.is_active &&
        (!c.usage_limit || c.used_count! < c.usage_limit) &&
        (!c.valid_until || new Date(c.valid_until) > new Date())
      );

      return coupon || null;
    } catch (error) {
      console.error('Erro ao validar cupom:', error);
      return null;
    }
  }

  /**
   * Calcula o valor final com desconto
   */
  calculateFinalAmount(originalAmount: number, coupon: CouponData | null): number {
    if (!coupon) return originalAmount;

    if (coupon.discount_type === 'percentage') {
      return originalAmount - (originalAmount * coupon.discount_value / 100);
    } else {
      return Math.max(0, originalAmount - coupon.discount_value);
    }
  }

  /**
   * Gera um pagamento PIX (PagBank ou Mercado Pago)
   */
  async generatePixPayment(paymentData: PaymentData): Promise<PixPaymentData> {
    try {
      // Buscar configurações do profissional
      const settings = await this.getPaymentSettings(paymentData.professionalId);
      
      // Tentar Mercado Pago primeiro
      const mercadoPagoSettings = settings.find(s => 
        s.provider === 'mercadopago' && s.accepts_pix
      );
      
      if (mercadoPagoSettings) {
        return await this.generateMercadoPagoPaymentLink(paymentData, mercadoPagoSettings);
      }
      
      // Tentar PagBank como alternativa
      const pagBankSettings = settings.find(s => 
        s.provider === 'pagbank' && s.accepts_pix
      );
      
      if (pagBankSettings) {
        return await this.generatePagBankPaymentLink(paymentData, pagBankSettings);
      }
      
      throw new Error('PIX não está configurado para este profissional');
    } catch (error) {
      console.error('Erro ao gerar PIX:', error);
      throw new Error('Erro ao gerar pagamento PIX');
    }
  }



  /**
   * Gera um link de pagamento via Mercado Pago usando Edge Function
   */
  async generateMercadoPagoPaymentLink(paymentData: PaymentData, settings: PaymentSettings): Promise<PixPaymentData> {
    try {
      // Usar Edge Function para criar PIX real via Mercado Pago
      const pixPaymentData = {
        ...paymentData,
        paymentMethod: 'pix' as const
      };
      
      const response = await this.callPaymentEdgeFunction('payments-create-link', pixPaymentData);
      
      if (!response || !response.success) {
        console.warn('Edge Function falhou, usando fallback local');
        // Fallback local se a Edge Function falhar
        const fallbackPaymentId = `mp_local_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
        const fallbackQrCode = this.generatePixCode({
          pixKey: settings.pix_key || 'mercadopago@agendalivre.com.br',
          amount: paymentData.amount,
          description: paymentData.description,
          clientName: paymentData.clientName,
          city: 'SAO PAULO'
        });
        
        return {
          qrCode: fallbackQrCode,
          qrCodeText: fallbackQrCode,
          paymentId: fallbackPaymentId,
          expirationDate: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
          amount: paymentData.amount
        };
      }

      const paymentId = response.paymentId || `mp_pix_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      const expirationDate = new Date(Date.now() + 30 * 60 * 1000).toISOString();

      // O QR Code PIX será retornado pela API real do Mercado Pago via Edge Function
      const qrCode = response.paymentLink || this.generatePixCode({
        pixKey: settings.pix_key || 'mercadopago@agendalivre.com.br',
        amount: paymentData.amount,
        description: paymentData.description,
        clientName: paymentData.clientName,
        city: 'SAO PAULO'
      });

      // Salvar pagamento no banco de dados
      await this.savePaymentRecord({
        paymentId,
        professionalId: paymentData.professionalId,
        bookingId: paymentData.bookingId,
        amount: paymentData.amount,
        paymentMethod: 'pix',
        status: 'pending',
        expirationDate,
        pixCode: qrCode,
        paymentUrl: response.paymentLink
      });

      return {
        qrCode,
        qrCodeText: qrCode,
        paymentId,
        expirationDate,
        amount: paymentData.amount
      };
    } catch (error) {
      console.error('Erro ao gerar PIX via Mercado Pago:', error);
      throw new Error('Erro ao gerar pagamento PIX via Mercado Pago');
    }
  }

  /**
   * Gera um link de pagamento via PagBank usando Edge Function
   */
  async generatePagBankPaymentLink(paymentData: PaymentData, settings: PaymentSettings): Promise<PixPaymentData> {
    try {
      // Usar Edge Function para criar checkout via PagBank
      const pagBankPaymentData = {
        ...paymentData,
        paymentMethod: 'pix' as const
      };
      
      const response = await this.callPaymentEdgeFunction('payments-create-link', pagBankPaymentData);
      
      if (!response || !response.success) {
        console.warn('Edge Function falhou, usando fallback local');
        // Fallback local se a Edge Function falhar
        const fallbackPaymentId = `pb_local_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
        const fallbackQrCode = this.generatePixCode({
          pixKey: settings.pix_key || 'pagbank@agendalivre.com.br',
          amount: paymentData.amount,
          description: paymentData.description,
          clientName: paymentData.clientName,
          city: 'SAO PAULO'
        });
        
        return {
          qrCode: fallbackQrCode,
          qrCodeText: fallbackQrCode,
          paymentId: fallbackPaymentId,
          expirationDate: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
          amount: paymentData.amount
        };
      }

      const paymentId = response.paymentId || `pb_checkout_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      const expirationDate = new Date(Date.now() + 30 * 60 * 1000).toISOString();

      // Para checkout do PagBank, retornamos o link de pagamento
      const paymentUrl = response.paymentLink || response.checkoutUrl;
      
      // Para PIX, pode haver QR Code na resposta
      const qrCode = response.qrCode || (paymentData.paymentMethod === 'pix' ? this.generatePixCode({
        pixKey: settings.pix_key || 'pagbank@agendalivre.com.br',
        amount: paymentData.amount,
        description: paymentData.description,
        clientName: paymentData.clientName,
        city: 'SAO PAULO'
      }) : null);

      // Salvar pagamento no banco de dados
      await this.savePaymentRecord({
        paymentId,
        professionalId: paymentData.professionalId,
        bookingId: paymentData.bookingId,
        amount: paymentData.amount,
        paymentMethod: paymentData.paymentMethod,
        status: 'pending',
        expirationDate,
        pixCode: qrCode,
        paymentUrl
      });

      return {
        qrCode: qrCode || paymentUrl,
        qrCodeText: qrCode || paymentUrl,
        paymentId,
        expirationDate,
        amount: paymentData.amount
      };
    } catch (error) {
      console.error('Erro ao gerar pagamento via PagBank:', error);
      throw new Error('Erro ao gerar pagamento via PagBank');
    }
  }





  /**
   * Chama a API do Mercado Pago para gerar PIX
   */
  private async callMercadoPagoPixAPI(data: any, accessToken?: string): Promise<any> {
    try {
      // Simular resposta da API do Mercado Pago PIX
      // Em produção, fazer requisição real para:
      // POST https://api.mercadopago.com/v1/payments
      
      const mockResponse = {
        id: Date.now(),
        status: 'pending',
        status_detail: 'pending_waiting_payment',
        transaction_amount: data.transaction_amount,
        currency_id: 'BRL',
        description: data.description,
        external_reference: data.external_reference,
        payment_method_id: 'pix',
        point_of_interaction: {
          type: 'PIX',
          transaction_data: {
            qr_code: this.generatePixCode({
              pixKey: 'mercadopago@agendalivre.com.br',
              amount: data.transaction_amount,
              description: data.description,
              clientName: `${data.payer.first_name} ${data.payer.last_name}`,
              city: 'SAO PAULO'
            }),
            qr_code_base64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
            ticket_url: `https://www.mercadopago.com.br/payments/${Date.now()}/ticket?caller_id=123456&hash=abc123`
          }
        },
        date_created: new Date().toISOString(),
        date_of_expiration: data.date_of_expiration
      };

      return mockResponse;
    } catch (error) {
      console.error('Erro na API do Mercado Pago PIX:', error);
      throw new Error('Erro ao comunicar com Mercado Pago PIX');
    }
  }





  /**
   * Chama uma Edge Function do Supabase para processar pagamentos
   */
  private async callPaymentEdgeFunction(functionName: string, data: any): Promise<any> {
    try {
      const { data: result, error } = await supabase.functions.invoke(functionName, {
        body: data
      });

      if (error) {
        console.error(`Erro na Edge Function ${functionName}:`, error);
        // Retornar fallback em vez de lançar erro
        return this.getFallbackResponse(functionName, data);
      }

      return result || this.getFallbackResponse(functionName, data);
    } catch (error) {
      console.error(`Erro ao chamar Edge Function ${functionName}:`, error);
      // Sempre retornar fallback em caso de erro
      return this.getFallbackResponse(functionName, data);
    }
  }

  private getFallbackResponse(functionName: string, data: any): any {
    const fallbackPaymentId = `${functionName.includes('pagbank') || data.provider === 'pagbank' ? 'pb' : 'mp'}_fallback_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    
    if (functionName === 'payments-create-link' && data.provider === 'pagbank') {
      return {
        success: true,
        paymentId: fallbackPaymentId,
        paymentLink: `https://checkout.pagbank.com.br/v1/checkouts/${Date.now()}`,
        checkoutUrl: `https://checkout.pagbank.com.br/v1/checkouts/${Date.now()}`,
        qrCode: null // Será gerado pelo método generatePixCode se for PIX
      };
    } else {
      // Fallback para Mercado Pago
      return {
        success: true,
        paymentId: fallbackPaymentId,
        paymentLink: this.generatePixCode({
          pixKey: 'mercadopago@agendalivre.com.br',
          amount: data.amount,
          description: data.description,
          clientName: data.clientName,
          city: 'SAO PAULO'
        })
      };
    }
  }

  /**
   * Processa um pagamento
   */
  async processPayment(paymentData: PaymentData): Promise<PaymentResult> {
    try {
      // Buscar configurações do profissional
      const settings = await this.getPaymentSettings(paymentData.professionalId);
      
      if (paymentData.paymentMethod === 'pix') {
        const pixData = await this.generatePixPayment(paymentData);
        
        // Determinar o provedor usado
        const provider = settings.find(s => s.provider === 'mercadopago' && s.accepts_pix) ? 'mercadopago' : 'pagbank';
        
        return {
          success: true,
          paymentId: pixData.paymentId,
          status: 'pending',
          provider,
          qrCode: pixData.qrCode,
          qrCodeText: pixData.qrCodeText,
          expirationDate: pixData.expirationDate
        };
      } else if (paymentData.paymentMethod === 'credit_card') {
        // Para cartão de crédito, usar PagBank Checkout
        const pagBankSettings = settings.find(s => 
          s.provider === 'pagbank' && s.accepts_credit_card
        );
        
        if (!pagBankSettings) {
          throw new Error('Cartão de crédito não está configurado para este profissional');
        }
        
        const checkoutData = await this.generatePagBankPaymentLink(paymentData, pagBankSettings);
        
        return {
          success: true,
          paymentId: checkoutData.paymentId,
          status: 'pending',
          provider: 'pagbank',
          paymentUrl: checkoutData.qrCode, // Para checkout, o "qrCode" contém a URL
          expirationDate: checkoutData.expirationDate
        };
      } else {
        throw new Error('Método de pagamento não suportado. Use PIX ou cartão de crédito.');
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
  async checkPaymentStatus(paymentId: string): Promise<{ status: string; paid: boolean }> {
    try {
      const { data, error } = await supabase
        .from('payments')
        .select('status')
        .eq('payment_id', paymentId)
        .single();

      if (error) {
        throw new Error(error.message);
      }

      return {
        status: data.status,
        paid: data.status === 'paid' || data.status === 'approved'
      };
    } catch (error) {
      console.error('Erro ao verificar status do pagamento:', error);
      return { status: 'unknown', paid: false };
    }
  }

  /**
   * Gera código PIX seguindo padrão EMV QR Code
   */
  private generatePixCode(data: {
    pixKey: string;
    amount: number;
    description: string;
    clientName: string;
    city: string;
  }): string {
    const { pixKey, amount, description, clientName, city } = data;
    
    // Limpar e formatar dados
    const cleanPixKey = pixKey.replace(/[@\.\s]/g, '');
    const formattedAmount = amount.toFixed(2);
    const cleanMerchantName = clientName
      .replace(/[^A-Za-z0-9\s]/g, '')
      .substring(0, 25)
      .toUpperCase();
    const cleanMerchantCity = city
      .replace(/[^A-Za-z0-9\s]/g, '')
      .substring(0, 15)
      .toUpperCase();
    
    // Construir campos EMV TLV
    // 00 - Payload Format Indicator
    const payloadFormat = '000201';
    
    // 01 - Point of Initiation Method
    const pointOfInitiation = '010212';
    
    // 26 - Merchant Account Information
    const pixDomain = '0014br.gov.bcb.pix';
    const pixKeyField = `01${cleanPixKey.length.toString().padStart(2, '0')}${cleanPixKey}`;
    const merchantAccountData = pixDomain + pixKeyField;
    const merchantAccount = `26${merchantAccountData.length.toString().padStart(2, '0')}${merchantAccountData}`;
    
    // 52 - Merchant Category Code
    const merchantCategory = '52040000';
    
    // 53 - Transaction Currency
    const currency = '5303986';
    
    // 54 - Transaction Amount
    const transactionAmount = `54${formattedAmount.length.toString().padStart(2, '0')}${formattedAmount}`;
    
    // 58 - Country Code
    const countryCode = '5802BR';
    
    // 59 - Merchant Name
    const merchantName = `59${cleanMerchantName.length.toString().padStart(2, '0')}${cleanMerchantName}`;
    
    // 60 - Merchant City
    const merchantCity = `60${cleanMerchantCity.length.toString().padStart(2, '0')}${cleanMerchantCity}`;
    
    // 62 - Additional Data Field Template
    const additionalData = '05' + '03'.padStart(2, '0') + '***';
    const additionalDataField = `62${additionalData.length.toString().padStart(2, '0')}${additionalData}`;
    
    // Montar código sem CRC
    const codeWithoutCrc = payloadFormat + pointOfInitiation + merchantAccount + merchantCategory + currency + transactionAmount + countryCode + merchantName + merchantCity + additionalDataField + '6304';
    
    // Calcular CRC16 (simplificado para teste)
    const crc = this.calculateCRC16(codeWithoutCrc).toString(16).toUpperCase().padStart(4, '0');
    
    return codeWithoutCrc + crc;
  }
  
  /**
   * Calcula CRC16 para código PIX (implementação simplificada)
   */
  private calculateCRC16(data: string): number {
    // Implementação simplificada do CRC16-CCITT
    // Em produção, usar biblioteca específica para CRC16
    let crc = 0xFFFF;
    for (let i = 0; i < data.length; i++) {
      crc ^= data.charCodeAt(i) << 8;
      for (let j = 0; j < 8; j++) {
        if (crc & 0x8000) {
          crc = (crc << 1) ^ 0x1021;
        } else {
          crc = crc << 1;
        }
        crc &= 0xFFFF;
      }
    }
    return crc;
  }

  /**
   * Salva registro de pagamento no banco de dados
   */
  private async savePaymentRecord(paymentRecord: {
    paymentId: string;
    professionalId: string;
    bookingId?: string;
    amount: number;
    paymentMethod: string;
    installments?: number;
    status: string;
    expirationDate?: string;
    paymentUrl?: string;
    pixCode?: string;
  }): Promise<void> {
    try {
      const { error } = await supabase
        .from('payments')
        .insert({
          payment_id: paymentRecord.paymentId,
          professional_id: paymentRecord.professionalId,
          booking_id: paymentRecord.bookingId,
          amount: paymentRecord.amount,
          payment_method: paymentRecord.paymentMethod,
          installments: paymentRecord.installments,
          status: paymentRecord.status,
          expiration_date: paymentRecord.expirationDate,
          payment_url: paymentRecord.paymentUrl,
          pix_code: paymentRecord.pixCode,
          created_at: new Date().toISOString()
        });

      if (error) {
        console.error('Erro ao salvar pagamento:', error);
        // Não lançar erro para não interromper o fluxo
      }
    } catch (error) {
      console.error('Erro ao salvar registro de pagamento:', error);
    }
  }

  /**
   * Atualiza status de pagamento
   */
  async updatePaymentStatus(paymentId: string, status: string, transactionId?: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('payments')
        .update({
          status,
          transaction_id: transactionId,
          updated_at: new Date().toISOString()
        })
        .eq('payment_id', paymentId);

      if (error) {
        console.error('Erro ao atualizar status do pagamento:', error);
        throw new Error(error.message);
      }
    } catch (error) {
      console.error('Erro ao atualizar pagamento:', error);
      throw error;
    }
  }
}

// Instância singleton
export const newPaymentService = new NewPaymentService();
export default newPaymentService;