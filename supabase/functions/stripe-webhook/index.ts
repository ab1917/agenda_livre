import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, stripe-signature',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE'
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// Função para verificar assinatura do webhook do Stripe
async function verifyStripeSignature(
  body: string,
  signature: string,
  secret: string
): Promise<boolean> {
  try {
    // Extrair timestamp e signature do header stripe-signature
    // Formato: t=1492774577,v1=5257a869e7ecebeda32affa62cdca3fa51cad7e77a0e56ff536d0ce8e108d8bd
    const elements = signature.split(',');
    const signatureElements: { [key: string]: string } = {};
    
    for (const element of elements) {
      const [key, value] = element.split('=');
      signatureElements[key] = value;
    }
    
    const timestamp = signatureElements.t;
    const expectedSignature = signatureElements.v1;
    
    if (!timestamp || !expectedSignature) {
      throw new Error('Invalid signature format');
    }
    
    // Verificar se o timestamp não é muito antigo (5 minutos)
    const currentTime = Math.floor(Date.now() / 1000);
    if (currentTime - parseInt(timestamp) > 300) {
      throw new Error('Timestamp too old');
    }
    
    // Criar payload para verificação
    const payload = `${timestamp}.${body}`;
    
    // Gerar HMAC SHA-256
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    
    const signature_buffer = await crypto.subtle.sign(
      "HMAC",
      key,
      encoder.encode(payload)
    );
    
    const computed_signature = Array.from(new Uint8Array(signature_buffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    
    return computed_signature === expectedSignature;
  } catch (error) {
    console.error('Erro na verificação da assinatura Stripe:', error);
    return false;
  }
}

// Função para processar pagamento bem-sucedido
async function handlePaymentSucceeded(paymentIntent: any, professionalId: string) {
  try {
    console.log('Processando pagamento bem-sucedido Stripe:', paymentIntent.id);
    
    // Buscar o pagamento no banco de dados
    const { data: payment, error: paymentError } = await supabase
      .from('payments')
      .select('*')
      .eq('provider_payment_id', paymentIntent.id)
      .eq('professional_id', professionalId)
      .single();
    
    if (paymentError || !payment) {
      console.error('Erro ao buscar pagamento:', paymentError);
      return;
    }
    
    // Atualizar status do pagamento
    const { error: updatePaymentError } = await supabase
      .from('payments')
      .update({ 
        status: 'paid',
        provider_data: { payment_intent: paymentIntent },
        updated_at: new Date().toISOString()
      })
      .eq('id', payment.id);
    
    if (updatePaymentError) {
      console.error('Erro ao atualizar pagamento:', updatePaymentError);
      return;
    }
    
    // Se houver booking_id, atualizar o agendamento
    if (payment.booking_id) {
      const { error: updateBookingError } = await supabase
        .from('appointments')
        .update({ 
          status: 'confirmed',
          payment_status: 'paid',
          updated_at: new Date().toISOString()
        })
        .eq('id', payment.booking_id);
      
      if (updateBookingError) {
        console.error('Erro ao atualizar agendamento:', updateBookingError);
      }
    }
    
    console.log(`Pagamento Stripe processado com sucesso: ${payment.id}`);
  } catch (error) {
    console.error('Erro ao processar pagamento bem-sucedido:', error);
  }
}

// Função para processar pagamento falhado
async function handlePaymentFailed(paymentIntent: any, professionalId: string) {
  try {
    console.log('Processando pagamento falhado Stripe:', paymentIntent.id);
    
    // Buscar o pagamento no banco de dados
    const { data: payment, error: paymentError } = await supabase
      .from('payments')
      .select('*')
      .eq('provider_payment_id', paymentIntent.id)
      .eq('professional_id', professionalId)
      .single();
    
    if (paymentError || !payment) {
      console.error('Erro ao buscar pagamento:', paymentError);
      return;
    }
    
    // Atualizar status do pagamento
    const { error: updatePaymentError } = await supabase
      .from('payments')
      .update({ 
        status: 'failed',
        provider_data: { payment_intent: paymentIntent },
        updated_at: new Date().toISOString()
      })
      .eq('id', payment.id);
    
    if (updatePaymentError) {
      console.error('Erro ao atualizar pagamento:', updatePaymentError);
      return;
    }
    
    // Se houver booking_id, atualizar o agendamento
    if (payment.booking_id) {
      const { error: updateBookingError } = await supabase
        .from('appointments')
        .update({ 
          status: 'cancelled',
          payment_status: 'failed',
          updated_at: new Date().toISOString()
        })
        .eq('id', payment.booking_id);
      
      if (updateBookingError) {
        console.error('Erro ao atualizar agendamento:', updateBookingError);
      }
    }
    
    console.log(`Pagamento Stripe falhado processado: ${payment.id}`);
  } catch (error) {
    console.error('Erro ao processar pagamento falhado:', error);
  }
}

// Função para processar checkout completado
async function handleCheckoutCompleted(session: any, professionalId: string) {
  try {
    console.log('Processando checkout completado Stripe:', session.id);
    
    const paymentIntentId = session.payment_intent;
    
    // Buscar o pagamento no banco de dados
    const { data: payment, error: paymentError } = await supabase
      .from('payments')
      .select('*')
      .eq('provider_payment_id', paymentIntentId)
      .eq('professional_id', professionalId)
      .single();
    
    if (paymentError || !payment) {
      console.error('Erro ao buscar pagamento:', paymentError);
      return;
    }
    
    // Atualizar dados do checkout session
    const providerData = payment.provider_data || {};
    providerData.checkout_session = session;
    
    const { error: updatePaymentError } = await supabase
      .from('payments')
      .update({ 
        provider_data: providerData,
        updated_at: new Date().toISOString()
      })
      .eq('id', payment.id);
    
    if (updatePaymentError) {
      console.error('Erro ao atualizar pagamento:', updatePaymentError);
    }
    
    console.log(`Checkout Stripe completado: ${payment.id}`);
  } catch (error) {
    console.error('Erro ao processar checkout completado:', error);
  }
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = await req.text();
    const stripeSignature = req.headers.get('stripe-signature');
    
    console.log('Stripe Webhook recebido:', body);
    
    let event;
    try {
      event = JSON.parse(body);
    } catch (err) {
      console.error('Erro ao fazer parse do JSON:', err);
      return new Response('Invalid JSON', { status: 400 });
    }
    
    // Extrair professional_id da URL
    const url = new URL(req.url);
    const professionalId = url.searchParams.get('professional_id');
    
    if (!professionalId) {
      console.error('professional_id não fornecido');
      return new Response('professional_id required', { status: 400 });
    }
    
    // Buscar configurações de pagamento do profissional
    const { data: paymentSettings, error: settingsError } = await supabase
      .from('payment_settings')
      .select('webhook_url, webhook_secret, access_token')
      .eq('professional_id', professionalId)
      .eq('provider', 'stripe')
      .single();
    
    if (settingsError || !paymentSettings) {
      console.error('Configurações de pagamento não encontradas:', settingsError);
      return new Response('Payment settings not found', { status: 404 });
    }
    
    // Verificar assinatura se stripe-signature estiver presente
    if (stripeSignature && paymentSettings.webhook_secret) {
      const isValidSignature = await verifyStripeSignature(
        body,
        stripeSignature,
        paymentSettings.webhook_secret
      );
      
      if (!isValidSignature) {
        console.error('Assinatura Stripe inválida');
        return new Response('Invalid signature', { status: 401 });
      }
    }
    
    console.log(`Evento Stripe recebido: ${event.type}`);
    
    // Registrar o evento no banco de dados
    const { error: logError } = await supabase.rpc('register_webhook_event', {
      p_event_id: `stripe_${event.id}_${professionalId}`,
      p_event_type: `stripe.${event.type}`,
      p_event_data: {
        ...event,
        professional_id: professionalId,
        provider: 'stripe'
      }
    });
    
    if (logError) {
      console.error('Erro ao registrar evento:', logError);
    }
    
    // Processar eventos específicos do Stripe
    switch (event.type) {
      case 'payment_intent.succeeded':
        await handlePaymentSucceeded(event.data.object, professionalId);
        break;
      case 'payment_intent.payment_failed':
        await handlePaymentFailed(event.data.object, professionalId);
        break;
      case 'checkout.session.completed':
        await handleCheckoutCompleted(event.data.object, professionalId);
        break;
      case 'invoice.payment_succeeded':
        // Para assinaturas recorrentes
        console.log('Invoice payment succeeded:', event.data.object.id);
        break;
      case 'invoice.payment_failed':
        // Para assinaturas recorrentes
        console.log('Invoice payment failed:', event.data.object.id);
        break;
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        // Para gerenciamento de assinaturas
        console.log(`Subscription event: ${event.type}`, event.data.object.id);
        break;
      default:
        console.log(`Evento Stripe não processado: ${event.type}`);
    }
    
    return new Response(JSON.stringify({ received: true }), {
      headers: { 
        "Content-Type": "application/json",
        ...corsHeaders
      },
      status: 200,
    });
  } catch (err) {
    console.error(`Erro no webhook Stripe: ${err.message}`);
    return new Response(`Erro no webhook: ${err.message}`, { 
      status: 500,
      headers: corsHeaders
    });
  }
});
