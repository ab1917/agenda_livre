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
      .eq('provider', 'stripe')
      .eq('is_active', true)
      .single()

    if (settingsError || !settings) {
      throw new Error('Configurações do Stripe não encontradas ou inativas')
    }

    // Create Stripe Payment Intent
    const stripeData = {
      amount: Math.round(paymentData.amount * 100), // Stripe expects cents
      currency: 'brl',
      description: paymentData.description,
      metadata: {
        professional_id: paymentData.professionalId,
        booking_id: paymentData.bookingId || '',
        client_name: paymentData.clientName,
        client_email: paymentData.clientEmail,
        client_phone: paymentData.clientPhone
      },
      receipt_email: paymentData.clientEmail,
      setup_future_usage: 'off_session' // For future payments
    }

    // Add payment method specific configurations
    if (paymentData.paymentMethod === 'credit_card') {
      stripeData.payment_method_types = ['card']
      if (paymentData.installments && paymentData.installments > 1) {
        // Stripe doesn't support installments directly in Brazil
        // This would need to be handled differently or use Stripe's installment features
        stripeData.metadata.installments = paymentData.installments.toString()
      }
    }

    // Make request to Stripe API
    const stripeResponse = await fetch('https://api.stripe.com/v1/payment_intents', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${settings.access_token}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams(stripeData as any).toString()
    })

    const stripeResult = await stripeResponse.json()

    if (!stripeResponse.ok) {
      console.error('Stripe API Error:', stripeResult)
      throw new Error(stripeResult.error?.message || 'Erro na API do Stripe')
    }

    // Create Checkout Session for better UX
    const checkoutData = {
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'brl',
          product_data: {
            name: paymentData.description,
          },
          unit_amount: Math.round(paymentData.amount * 100),
        },
        quantity: 1,
      }],
      mode: 'payment',
      success_url: `${req.headers.get('origin') || 'https://agendalivre.ab7digital.com.br'}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${req.headers.get('origin') || 'https://agendalivre.ab7digital.com.br'}/payment/cancel`,
      customer_email: paymentData.clientEmail,
      metadata: {
        professional_id: paymentData.professionalId,
        booking_id: paymentData.bookingId || '',
        payment_intent_id: stripeResult.id
      }
    }

    const checkoutResponse = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${settings.access_token}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams(checkoutData as any).toString()
    })

    const checkoutResult = await checkoutResponse.json()

    if (!checkoutResponse.ok) {
      console.error('Stripe Checkout Error:', checkoutResult)
      // Continue without checkout session, use payment intent directly
    }

    // Save payment record to database
    const { error: paymentError } = await supabaseClient
      .from('payments')
      .insert({
        professional_id: paymentData.professionalId,
        booking_id: paymentData.bookingId,
        provider: 'stripe',
        provider_payment_id: stripeResult.id,
        amount: paymentData.amount,
        currency: 'BRL',
        status: stripeResult.status,
        payment_method: paymentData.paymentMethod,
        installments: paymentData.installments || 1,
        client_name: paymentData.clientName,
        client_email: paymentData.clientEmail,
        client_phone: paymentData.clientPhone,
        description: paymentData.description,
        provider_data: {
          payment_intent: stripeResult,
          checkout_session: checkoutResult
        },
        created_at: new Date().toISOString()
      })

    if (paymentError) {
      console.error('Database error:', paymentError)
      // Don't throw here, payment was created successfully in Stripe
    }

    // Prepare response
    const response = {
      success: true,
      paymentId: stripeResult.id,
      status: stripeResult.status,
      provider: 'stripe',
      amount: paymentData.amount,
      paymentUrl: checkoutResult.url || null,
      clientSecret: stripeResult.client_secret,
      checkoutSessionId: checkoutResult.id,
      providerData: {
        payment_intent: {
          id: stripeResult.id,
          status: stripeResult.status,
          amount: stripeResult.amount,
          currency: stripeResult.currency,
          client_secret: stripeResult.client_secret,
          created: stripeResult.created
        },
        checkout_session: checkoutResult.id ? {
          id: checkoutResult.id,
          url: checkoutResult.url,
          payment_status: checkoutResult.payment_status
        } : null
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
        provider: 'stripe'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      },
    )
  }
})
