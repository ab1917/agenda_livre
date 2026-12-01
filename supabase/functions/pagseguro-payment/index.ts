import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface PaymentRequest {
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

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    )

    // Parse request body
    const paymentData: PaymentRequest = await req.json()

    // Get payment settings for the professional
    const { data: settings, error: settingsError } = await supabaseClient
      .from('payment_settings')
      .select('*')
      .eq('professional_id', paymentData.professionalId)
      .eq('provider', 'pagseguro')
      .eq('is_active', true)
      .single()

    if (settingsError || !settings) {
      throw new Error('Configurações do PagSeguro não encontradas ou inativas')
    }

    // Determine PagSeguro API URL (sandbox or production)
    const isProduction = !settings.access_token.includes('sandbox')
    const baseUrl = isProduction 
      ? 'https://api.pagseguro.com' 
      : 'https://sandbox.api.pagseguro.com'

    // Prepare PagSeguro payment data
    const pagSeguroData = {
      reference_id: paymentData.bookingId || `booking_${Date.now()}`,
      description: paymentData.description,
      amount: {
        value: Math.round(paymentData.amount * 100), // PagSeguro expects cents
        currency: 'BRL'
      },
      payment_method: {
        type: paymentData.paymentMethod === 'pix' ? 'PIX' : 'CREDIT_CARD',
        installments: paymentData.installments || 1
      },
      customer: {
        name: paymentData.clientName,
        email: paymentData.clientEmail,
        tax_id: '00000000000', // CPF placeholder - should be collected from client
        phones: [{
          country: '55',
          area: paymentData.clientPhone.substring(0, 2),
          number: paymentData.clientPhone.substring(2)
        }]
      },
      notification_urls: settings.webhook_url ? [settings.webhook_url] : []
    }

    // Add payment method specific configurations
    if (paymentData.paymentMethod === 'pix') {
      pagSeguroData.payment_method = {
        type: 'PIX',
        pix: {
          expiration_date: new Date(Date.now() + 30 * 60 * 1000).toISOString() // 30 minutes
        }
      }
    }

    // Make request to PagSeguro API
    const psResponse = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${settings.access_token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(pagSeguroData)
    })

    const psResult = await psResponse.json()

    if (!psResponse.ok) {
      console.error('PagSeguro API Error:', psResult)
      throw new Error(psResult.error_messages?.[0]?.description || 'Erro na API do PagSeguro')
    }

    // For PIX payments, we need to get the QR code
    let qrCode = null
    let qrCodeText = null
    let paymentUrl = null

    if (paymentData.paymentMethod === 'pix' && psResult.qr_codes?.[0]) {
      qrCode = `data:image/png;base64,${psResult.qr_codes[0].text}`
      qrCodeText = psResult.qr_codes[0].text
    }

    // For other payment methods, get the payment link
    if (psResult.links) {
      const paymentLink = psResult.links.find((link: any) => link.rel === 'SELF' || link.rel === 'PAY')
      if (paymentLink) {
        paymentUrl = paymentLink.href
      }
    }

    // Save payment record to database
    const { error: paymentError } = await supabaseClient
      .from('payments')
      .insert({
        professional_id: paymentData.professionalId,
        booking_id: paymentData.bookingId,
        provider: 'pagseguro',
        provider_payment_id: psResult.id,
        amount: paymentData.amount,
        currency: 'BRL',
        status: psResult.status,
        payment_method: paymentData.paymentMethod,
        installments: paymentData.installments || 1,
        client_name: paymentData.clientName,
        client_email: paymentData.clientEmail,
        client_phone: paymentData.clientPhone,
        description: paymentData.description,
        provider_data: psResult,
        created_at: new Date().toISOString()
      })

    if (paymentError) {
      console.error('Database error:', paymentError)
      // Don't throw here, payment was created successfully in PagSeguro
    }

    // Prepare response
    const response = {
      success: true,
      paymentId: psResult.id,
      status: psResult.status,
      provider: 'pagseguro',
      amount: paymentData.amount,
      paymentUrl,
      qrCode,
      qrCodeText,
      expirationDate: psResult.expires_at,
      providerData: {
        id: psResult.id,
        status: psResult.status,
        reference_id: psResult.reference_id,
        amount: psResult.amount,
        payment_method: psResult.payment_method,
        customer: psResult.customer,
        created_at: psResult.created_at,
        expires_at: psResult.expires_at
      }
    }

    return new Response(
      JSON.stringify(response),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )

  } catch (error) {
    console.error('Payment processing error:', error)
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Erro interno do servidor',
        provider: 'pagseguro'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      },
    )
  }
})
