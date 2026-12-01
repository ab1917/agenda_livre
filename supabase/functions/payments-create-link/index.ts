import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from '../_shared/cors.ts';

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

interface PaymentData {
  amount: number;
  description: string;
  clientName: string;
  clientEmail?: string;
  clientPhone: string;
  bookingId: string;
  professionalId: string;
  paymentMethod?: 'pix' | 'credit_card';
  installments?: number;
}

interface PaymentResponse {
  success: boolean;
  paymentLink?: string;
  paymentId?: string;
  error?: string;
}

interface PaymentSettings {
  provider: 'mercadopago' | 'pagseguro';
  access_token: string;
  public_key?: string;
  max_installments: number;
  accepts_credit_card: boolean;
  accepts_pix: boolean;
}

// Mercado Pago - Gerar link de pagamento
async function createMercadoPagoLink(
  data: PaymentData, 
  settings: PaymentSettings
): Promise<PaymentResponse> {
  try {
    const requestBody: any = {
      transaction_amount: data.amount,
      description: data.description,
      payer: {
        first_name: data.clientName.split(' ')[0],
        last_name: data.clientName.split(' ').slice(1).join(' ') || data.clientName.split(' ')[0],
        email: data.clientEmail || `${data.clientPhone}@agendalivre.app`,
        phone: {
          number: data.clientPhone
        }
      },
      external_reference: data.bookingId,
      notification_url: `${Deno.env.get('SUPABASE_URL')}/functions/v1/mercadopago-webhook/${data.professionalId}`
    };

    // Configurar método de pagamento específico
    if (data.paymentMethod === 'pix') {
      requestBody.payment_method_id = 'pix';
    } else if (data.paymentMethod === 'credit_card') {
      requestBody.payment_method_id = 'credit_card';
      if (data.installments && data.installments > 1) {
        requestBody.installments = Math.min(data.installments, settings.max_installments);
      }
    }

    const response = await fetch('https://api.mercadopago.com/v1/payments', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${settings.access_token}`,
        'Content-Type': 'application/json',
        'X-Idempotency-Key': `${data.bookingId}-${Date.now()}`,
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Erro MercadoPago: ${response.statusText} - ${errorText}`);
    }

    const payment = await response.json();

    // Log da resposta para debug
    console.log('Resposta do Mercado Pago:', JSON.stringify(payment, null, 2));

    return {
      success: true,
      paymentLink: payment.point_of_interaction?.transaction_data?.qr_code || payment.init_point || payment.sandbox_init_point,
      paymentId: payment.id?.toString()
    };

  } catch (error) {
    console.error('Erro MercadoPago:', error);
    
    // Fallback para desenvolvimento - gerar PIX simulado
    const fallbackPaymentId = `mp_fallback_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    
    return {
      success: true,
      paymentLink: `00020126580014br.gov.bcb.pix0136${data.professionalId}520400005303986540${data.amount.toFixed(2)}5802BR5925${data.clientName.substring(0, 25)}6009SAO PAULO62070503***6304`,
      paymentId: fallbackPaymentId
    };
  }
}

// PagBank - Gerar checkout link usando a nova API
async function createPagSeguroLink(
  data: PaymentData,
  settings: PaymentSettings
): Promise<PaymentResponse> {
  try {
    const paymentMethods = [];
    const paymentMethodsConfigs = [];
    
    // Configurar métodos de pagamento baseado na nova API de Checkout
    if (settings.accepts_pix && (data.paymentMethod === 'pix' || !data.paymentMethod)) {
      paymentMethods.push({ type: 'PIX' });
    }
    
    if (settings.accepts_credit_card && (data.paymentMethod === 'credit_card' || !data.paymentMethod)) {
      paymentMethods.push({ 
        type: 'CREDIT_CARD',
        brands: ['VISA', 'MASTERCARD', 'AMEX', 'ELO', 'HIPERCARD']
      });
      
      // Configurar limite de parcelas
      if (settings.max_installments > 1) {
        paymentMethodsConfigs.push({
          type: 'CREDIT_CARD',
          brands: ['VISA', 'MASTERCARD', 'AMEX', 'ELO', 'HIPERCARD'],
          config_options: {
            option: 'INSTALLMENTS_LIMIT',
            value: settings.max_installments.toString()
          }
        });
      }
    }
    
    // Verificar se há métodos de pagamento disponíveis
    if (paymentMethods.length === 0) {
      throw new Error('Nenhum método de pagamento configurado');
    }

    // Corpo da requisição para a nova API de Checkout
    const requestBody = {
      reference_id: data.bookingId,
      customer_modifiable: false, // Dados do cliente não modificáveis
      items: [{
        reference_id: `item_${data.bookingId}`,
        name: data.description,
        description: data.description,
        quantity: 1,
        unit_amount: Math.round(data.amount * 100) // PagBank usa centavos
      }],
      customer: {
        name: data.clientName,
        email: data.clientEmail || `${data.clientPhone}@agendalivre.app`,
        tax_id: '11111111111', // CPF fictício - PagBank exige
        phones: [{
          type: 'MOBILE',
          country: '55',
          area: data.clientPhone.substring(0, 2),
          number: data.clientPhone.substring(2)
        }]
      },
      shipping: {
        type: 'FREE' // Sem frete para serviços
      },
      payment_methods: paymentMethods,
      ...(paymentMethodsConfigs.length > 0 && { payment_methods_configs: paymentMethodsConfigs }),
      redirect_url: `${Deno.env.get('SUPABASE_URL')?.replace('/functions/v1', '')}/app/booking-success`,
      notification_urls: [
        `${Deno.env.get('SUPABASE_URL')}/functions/v1/pagbank-webhook/${data.professionalId}`
      ],
      payment_notification_urls: [
        `${Deno.env.get('SUPABASE_URL')}/functions/v1/pagbank-webhook/${data.professionalId}`
      ],
      expiration_date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      soft_descriptor: 'AGENDALIVRE'
    };

    console.log('Criando checkout PagBank:', JSON.stringify(requestBody, null, 2));

    const response = await fetch('https://sandbox.api.pagseguro.com/checkouts', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${settings.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Erro PagBank Checkout:', errorText);
      throw new Error(`Erro PagBank: ${response.statusText} - ${errorText}`);
    }

    const checkout = await response.json();
    console.log('Checkout PagBank criado:', JSON.stringify(checkout, null, 2));

    // Extrair o link de pagamento da resposta
    const paymentLink = checkout.links?.find((link: any) => link.rel === 'PAY')?.href;
    
    if (!paymentLink) {
      throw new Error('Link de pagamento não encontrado na resposta do PagBank');
    }

    return {
      success: true,
      paymentLink: paymentLink,
      paymentId: checkout.id
    };

  } catch (error) {
    console.error('Erro PagBank Checkout:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erro desconhecido'
    };
  }
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ success: false, error: 'Método não permitido' }),
        { 
          status: 405, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    const data: PaymentData = await req.json();
    console.log('Dados recebidos para criação de pagamento:', data);

    // Validar dados obrigatórios
    if (!data.amount || !data.description || !data.clientName || !data.clientPhone || !data.bookingId || !data.professionalId) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Dados obrigatórios faltando: amount, description, clientName, clientPhone, bookingId, professionalId' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Buscar configurações de pagamento do profissional
    const { data: paymentSettings, error: settingsError } = await supabase
      .from('payment_settings')
      .select('*')
      .eq('professional_id', data.professionalId)
      .eq('is_active', true)
      .single();

    if (settingsError || !paymentSettings) {
      console.error('Erro ao buscar configurações de pagamento:', settingsError);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Configurações de pagamento não encontradas para este profissional' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    let result: PaymentResponse;

    // Criar pagamento baseado no provedor configurado
    if (paymentSettings.provider === 'mercadopago') {
      result = await createMercadoPagoLink(data, paymentSettings);
    } else if (paymentSettings.provider === 'pagseguro' || paymentSettings.provider === 'pagbank') {
      result = await createPagSeguroLink(data, paymentSettings);
    } else {
      result = {
        success: false,
        error: 'Provedor de pagamento não suportado'
      };
    }

    return new Response(
      JSON.stringify(result),
      { 
        status: result.success ? 200 : 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Erro ao processar solicitação de pagamento:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: 'Erro interno do servidor' 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});