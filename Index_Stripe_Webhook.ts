// Webhook handler para eventos do Stripe
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@14.21.0";
const STRIPE_SECRET_KEY = Deno.env.get("STRIPE_SECRET_KEY") || "";
const STRIPE_WEBHOOK_SECRET = Deno.env.get("STRIPE_WEBHOOK_SECRET") || "whsec_test_secret_key";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const stripe = new Stripe(STRIPE_SECRET_KEY, {
  apiVersion: "2024-06-20",
  httpClient: Stripe.createFetchHttpClient()
});

// Manual signature verification function
async function verifyStripeSignature(payload: string, signature: string, secret: string): Promise<boolean> {
  try {
    const elements = signature.split(',');
    let timestamp = '';
    let v1 = '';
    
    for (const element of elements) {
      const [key, value] = element.split('=');
      if (key === 't') timestamp = value;
      if (key === 'v1') v1 = value;
    }
    
    if (!timestamp || !v1) return false;
    
    // Remove 'whsec_' prefix if present
    const cleanSecret = secret.startsWith('whsec_') ? secret.substring(6) : secret;
    
    const signedPayload = `${timestamp}.${payload}`;
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(cleanSecret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    
    const signature_bytes = await crypto.subtle.sign(
      'HMAC',
      key,
      new TextEncoder().encode(signedPayload)
    );
    
    const expected = Array.from(new Uint8Array(signature_bytes))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    
    console.log('Debug - Expected signature:', expected);
    console.log('Debug - Received signature:', v1);
    console.log('Debug - Timestamp:', timestamp);
    console.log('Debug - Payload length:', payload.length);
    
    return expected === v1;
  } catch (error) {
    console.error('Signature verification error:', error);
    return false;
  }
}
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
// Função para processar checkout session concluída
async function handleCheckoutCompleted(session) {
  try {
    console.log('Processando checkout session concluída:', session.id);
    const customerId = session.customer;
    const subscriptionId = session.subscription;
    const clientReferenceId = session.client_reference_id;
    if (!customerId || !subscriptionId || !clientReferenceId) {
      console.error('Dados insuficientes na session:', {
        customerId,
        subscriptionId,
        clientReferenceId
      });
      return;
    }
    // Buscar detalhes da assinatura no Stripe
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    const priceId = subscription.items.data[0]?.price.id;
    // Mapear price_id para plan_code
    let planCode = 'FREE';
    switch(priceId){
      case Deno.env.get('STRIPE_START_PRICE_ID'):
        planCode = 'START';
        break;
      case Deno.env.get('STRIPE_PRO_PRICE_ID'):
        planCode = 'PRO';
        break;
      case Deno.env.get('STRIPE_SUPER_PLUS_PRICE_ID'):
        planCode = 'SUPER_PLUS';
        break;
    }
    // Buscar o plano no banco de dados
    const { data: planData, error: planError } = await supabase.from('plans').select('id').eq('code', planCode).single();
    if (planError || !planData) {
      console.error('Erro ao buscar plano:', planError);
      return;
    }
    // Criar ou atualizar assinatura no banco
    const { error: upsertError } = await supabase.from('subscriptions').upsert({
      user_id: clientReferenceId,
      plan_id: planData.id,
      stripe_subscription_id: subscriptionId,
      stripe_customer_id: customerId,
      status: subscription.status,
      current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
      current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
      cancel_at_period_end: subscription.cancel_at_period_end,
      canceled_at: subscription.canceled_at ? new Date(subscription.canceled_at * 1000).toISOString() : null,
      updated_at: new Date().toISOString()
    }, {
      onConflict: 'user_id'
    });
    if (upsertError) {
      console.error('Erro ao criar/atualizar assinatura:', upsertError);
      return;
    }
    // Criar limites do plano para o usuário
    const { error: limitsError } = await supabase.rpc('create_plan_limits_for_user', {
      p_user_id: clientReferenceId,
      p_plan_id: planData.id
    });
    if (limitsError) {
      console.error('Erro ao criar limites do plano:', limitsError);
    }
    console.log(`Mudança de plano processada com sucesso: usuário ${clientReferenceId} -> plano ${planCode}`);
  } catch (error) {
    console.error('Erro ao processar checkout session:', error);
  }
}
// Função para processar pagamento bem-sucedido
async function handlePaymentSucceeded(invoice) {
  try {
    console.log('Processando pagamento bem-sucedido:', invoice.id);
    const subscriptionId = invoice.subscription;
    const customerId = invoice.customer;
    if (!subscriptionId || !customerId) {
      console.error('Dados insuficientes no invoice:', {
        subscriptionId,
        customerId
      });
      return;
    }
    // Buscar detalhes da assinatura no Stripe
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    const priceId = subscription.items.data[0]?.price.id;
    // Mapear price_id para plan_code
    let planCode = 'FREE';
    switch(priceId){
      case Deno.env.get('STRIPE_START_PRICE_ID'):
        planCode = 'START';
        break;
      case Deno.env.get('STRIPE_PRO_PRICE_ID'):
        planCode = 'PRO';
        break;
      case Deno.env.get('STRIPE_SUPER_PLUS_PRICE_ID'):
        planCode = 'SUPER_PLUS';
        break;
    }
    // Buscar o plano no banco de dados
    const { data: planData, error: planError } = await supabase.from('plans').select('id').eq('code', planCode).single();
    if (planError || !planData) {
      console.error('Erro ao buscar plano:', planError);
      return;
    }
    // Buscar usuário pela assinatura
    const { data: subscriptionData, error: subError } = await supabase.from('subscriptions').select('user_id').eq('stripe_subscription_id', subscriptionId).single();
    if (subError || !subscriptionData) {
      console.error('Erro ao buscar assinatura:', subError);
      return;
    }
    // Atualizar assinatura com novo plano (mudança de plano confirmada por pagamento)
    const { error: updateError } = await supabase.from('subscriptions').update({
      plan_id: planData.id,
      status: subscription.status,
      current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
      current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
      cancel_at_period_end: subscription.cancel_at_period_end,
      canceled_at: subscription.canceled_at ? new Date(subscription.canceled_at * 1000).toISOString() : null,
      updated_at: new Date().toISOString()
    }).eq('stripe_subscription_id', subscriptionId);
    if (updateError) {
      console.error('Erro ao atualizar assinatura:', updateError);
      return;
    }
    // Atualizar limites do plano
    const { error: limitsError } = await supabase.rpc('create_plan_limits_for_user', {
      p_user_id: subscriptionData.user_id,
      p_plan_id: planData.id
    });
    if (limitsError) {
      console.error('Erro ao atualizar limites do plano:', limitsError);
    }
    console.log(`Mudança de plano confirmada por pagamento: usuário ${subscriptionData.user_id} -> plano ${planCode}`);
  } catch (error) {
    console.error('Erro ao processar pagamento bem-sucedido:', error);
  }
}
// Função para processar falha de pagamento
async function handlePaymentFailed(invoice) {
  try {
    console.log('Processando falha de pagamento:', invoice.id);
    const subscriptionId = invoice.subscription;
    if (!subscriptionId) {
      console.error('ID da assinatura não encontrado no invoice');
      return;
    }
    // Atualizar status da assinatura para past_due
    const { error } = await supabase.from('subscriptions').update({
      status: 'past_due',
      updated_at: new Date().toISOString()
    }).eq('stripe_subscription_id', subscriptionId);
    if (error) {
      console.error('Erro ao atualizar status da assinatura:', error);
    }
    console.log(`Status da assinatura atualizado para past_due: ${subscriptionId}`);
  } catch (error) {
    console.error('Erro ao processar falha de pagamento:', error);
  }
}
// Função para processar mudanças de assinatura (upgrades/downgrades)
async function handleSubscriptionUpdated(subscription) {
  try {
    console.log('Processando mudança de assinatura:', subscription.id);
    const subscriptionId = subscription.id;
    const customerId = subscription.customer;
    const priceId = subscription.items.data[0]?.price.id;
    if (!subscriptionId || !customerId || !priceId) {
      console.error('Dados insuficientes na assinatura:', {
        subscriptionId,
        customerId,
        priceId
      });
      return;
    }
    // Mapear price_id para plan_code
    let planCode = 'FREE';
    switch(priceId){
      case Deno.env.get('STRIPE_START_PRICE_ID'):
        planCode = 'START';
        break;
      case Deno.env.get('STRIPE_PRO_PRICE_ID'):
        planCode = 'PRO';
        break;
      case Deno.env.get('STRIPE_SUPER_PLUS_PRICE_ID'):
        planCode = 'SUPER_PLUS';
        break;
    }
    // Buscar o plano no banco de dados
    const { data: planData, error: planError } = await supabase.from('plans').select('id').eq('code', planCode).single();
    if (planError || !planData) {
      console.error('Erro ao buscar plano:', planError);
      return;
    }
    // Buscar usuário pela assinatura
    const { data: subscriptionData, error: subError } = await supabase.from('subscriptions').select('user_id').eq('stripe_subscription_id', subscriptionId).single();
    if (subError || !subscriptionData) {
      console.error('Erro ao buscar assinatura:', subError);
      return;
    }
    // Atualizar assinatura com novo plano
    const { error: updateError } = await supabase.from('subscriptions').update({
      plan_id: planData.id,
      status: subscription.status,
      current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
      current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
      cancel_at_period_end: subscription.cancel_at_period_end,
      canceled_at: subscription.canceled_at ? new Date(subscription.canceled_at * 1000).toISOString() : null,
      updated_at: new Date().toISOString()
    }).eq('stripe_subscription_id', subscriptionId);
    if (updateError) {
      console.error('Erro ao atualizar assinatura:', updateError);
      return;
    }
    // Atualizar limites do plano
    const { error: limitsError } = await supabase.rpc('create_plan_limits_for_user', {
      p_user_id: subscriptionData.user_id,
      p_plan_id: planData.id
    });
    if (limitsError) {
      console.error('Erro ao atualizar limites do plano:', limitsError);
    }
    console.log(`Mudança de plano processada: usuário ${subscriptionData.user_id} -> plano ${planCode}`);
  } catch (error) {
    console.error('Erro ao processar mudança de assinatura:', error);
  }
}
// Função para processar cancelamento de assinatura
async function handleSubscriptionDeleted(subscription) {
  try {
    console.log('Processando cancelamento de assinatura:', subscription.id);
    // Buscar usuário pela assinatura
    const { data: subscriptionData, error: subError } = await supabase.from('subscriptions').select('user_id').eq('stripe_subscription_id', subscription.id).single();
    if (subError || !subscriptionData) {
      console.error('Erro ao buscar assinatura:', subError);
      return;
    }
    // Buscar plano gratuito
    const { data: freePlan, error: planError } = await supabase.from('plans').select('id').eq('code', 'FREE').single();
    if (planError || !freePlan) {
      console.error('Erro ao buscar plano gratuito:', planError);
      return;
    }
    // Atualizar assinatura para plano gratuito
    const { error: updateError } = await supabase.from('subscriptions').update({
      plan_id: freePlan.id,
      status: 'canceled',
      canceled_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }).eq('stripe_subscription_id', subscription.id);
    if (updateError) {
      console.error('Erro ao cancelar assinatura:', updateError);
      return;
    }
    // Criar limites do plano gratuito
    const { error: limitsError } = await supabase.rpc('create_plan_limits_for_user', {
      p_user_id: subscriptionData.user_id,
      p_plan_id: freePlan.id
    });
    if (limitsError) {
      console.error('Erro ao criar limites do plano gratuito:', limitsError);
    }
    console.log(`Assinatura cancelada e usuário movido para plano gratuito: ${subscriptionData.user_id}`);
  } catch (error) {
    console.error('Erro ao processar cancelamento de assinatura:', error);
  }
}
serve(async (req)=>{
  try {
    const signature = req.headers.get("stripe-signature");
    if (!signature) {
      return new Response("Assinatura não encontrada", {
        status: 400
      });
    }
    const body = await req.text();
    let event;
    try {
      // Verify signature manually
      const isValidSignature = await verifyStripeSignature(body, signature, STRIPE_WEBHOOK_SECRET);
      if (!isValidSignature) {
        console.error('Invalid signature');
        return new Response('Invalid signature', { status: 400 });
      }
      
      // Parse the event
      event = JSON.parse(body) as Stripe.Event;
    } catch (err) {
      console.error(`Webhook Error: ${err.message}`);
      return new Response(`Webhook Error: ${err.message}`, {
        status: 400
      });
    }
    console.log(`Evento recebido: ${event.type}`);
    // Registrar o evento no banco de dados
    const { error } = await supabase.rpc("register_webhook_event", {
      p_event_id: event.id,
      p_event_type: event.type,
      p_event_data: event.data
    });
    if (error) {
      console.error(`Erro ao registrar evento: ${error.message}`);
      return new Response(`Erro ao registrar evento: ${error.message}`, {
        status: 500
      });
    }
    // Processar eventos específicos
    switch(event.type){
      case "checkout.session.completed":
        await handleCheckoutCompleted(event.data.object);
        break;
      case "customer.subscription.created":
        console.log(`Processando evento de assinatura criada: ${event.type}`);
        break;
      case "customer.subscription.updated":
        await handleSubscriptionUpdated(event.data.object);
        break;
      case "customer.subscription.deleted":
        await handleSubscriptionDeleted(event.data.object);
        break;
      case "invoice.payment_succeeded":
        await handlePaymentSucceeded(event.data.object);
        break;
      case "invoice.payment_failed":
        await handlePaymentFailed(event.data.object);
        break;
      default:
        console.log(`Evento não processado: ${event.type}`);
    }
    return new Response(JSON.stringify({
      received: true
    }), {
      headers: {
        "Content-Type": "application/json"
      },
      status: 200
    });
  } catch (err) {
    console.error(`Erro no webhook: ${err.message}`);
    return new Response(`Erro no webhook: ${err.message}`, {
      status: 500
    });
  }
});
