import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface PaymentData {
  token: string;
  issuer_id: string;
  payment_method_id: string;
  transaction_amount: number;
  installments: number;
  description: string;
  amount: number;
  clientName: string;
  clientPhone: string;
  bookingId: string;
  professionalId: string;
  external_reference: string;
  payer: {
    email: string;
    identification: {
      type: string;
      number: string;
    };
  };
}

interface PaymentSettings {
  provider: 'mercadopago' | 'pagseguro';
  access_token: string;
  public_key?: string;
  max_installments: number;
  accepts_credit_card: boolean;
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Create Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const paymentData: PaymentData = await req.json()

    if (!paymentData.professionalId || !paymentData.bookingId) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Dados obrigatórios não fornecidos' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Buscar configurações do profissional
    const { data: settings, error: settingsError } = await supabaseClient
      .from('payment_settings')
      .select('*')
      .eq('professional_id', paymentData.professionalId)
      .eq('is_active', true)
      .single()

    if (settingsError || !settings) {
      console.error('Erro ao buscar configurações:', settingsError)
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Configurações de pagamento não encontradas' 
        }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Processar pagamento baseado no provedor
    let paymentResult;
    
    if (settings.provider === 'mercadopago') {
      paymentResult = await processMercadoPagoPayment(paymentData, settings)
    } else {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Provedor de pagamento não suportado' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    if (paymentResult.success) {
      // Salvar informações do pagamento no banco
      const { error: insertError } = await supabaseClient
        .from('payments')
        .insert({
          booking_id: paymentData.bookingId,
          professional_id: paymentData.professionalId,
          provider_payment_id: paymentResult.paymentId,
          amount: paymentData.amount,
          status: paymentResult.status || 'pending',
          payment_method: paymentData.payment_method_id,
          provider: settings.provider,
          // external_reference: paymentData.external_reference, // column might not exist or be different
          client_name: paymentData.clientName,
          client_email: paymentData.payer.email,
          client_phone: paymentData.clientPhone,
          created_at: new Date().toISOString()
        })

      if (insertError) {
        console.error('Erro ao salvar pagamento:', insertError)
      }
    }

    return new Response(
      JSON.stringify(paymentResult),
      { 
        status: paymentResult.success ? 200 : 400, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Erro na função payments-process:', error)
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: 'Erro interno do servidor' 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})

async function processMercadoPagoPayment(
  paymentData: PaymentData, 
  settings: PaymentSettings
) {
  try {
    const requestBody = {
      token: paymentData.token,
      issuer_id: paymentData.issuer_id,
      payment_method_id: paymentData.payment_method_id,
      transaction_amount: paymentData.transaction_amount,
      installments: paymentData.installments,
      description: paymentData.description,
      external_reference: paymentData.external_reference,
      payer: {
        email: paymentData.payer.email,
        identification: {
          type: paymentData.payer.identification.type,
          number: paymentData.payer.identification.number
        }
      },
      notification_url: `${Deno.env.get('SUPABASE_URL')}/functions/v1/webhooks-mercadopago`,
      metadata: {
        booking_id: paymentData.bookingId,
        professional_id: paymentData.professionalId,
        client_name: paymentData.clientName,
        client_phone: paymentData.clientPhone
      }
    }

    const response = await fetch('https://api.mercadopago.com/v1/payments', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${settings.access_token}`,
        'Content-Type': 'application/json',
        'X-Idempotency-Key': `${paymentData.bookingId}-${Date.now()}`
      },
      body: JSON.stringify(requestBody)
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Erro MercadoPago:', response.status, errorText)
      return {
        success: false,
        error: 'Erro ao processar pagamento no Mercado Pago'
      }
    }

    const payment = await response.json()

    return {
      success: true,
      paymentId: payment.id?.toString(),
      status: payment.status,
      statusDetail: payment.status_detail,
      paymentData: {
        id: payment.id,
        status: payment.status,
        status_detail: payment.status_detail,
        transaction_amount: payment.transaction_amount,
        payment_method_id: payment.payment_method_id,
        installments: payment.installments,
        external_reference: payment.external_reference
      }
    }

  } catch (error) {
    console.error('Erro ao processar pagamento MercadoPago:', error)
    return {
      success: false,
      error: 'Erro interno ao processar pagamento'
    }
  }
}