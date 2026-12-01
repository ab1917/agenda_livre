import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@14.25.0?target=deno";

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, stripe-signature',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE'
};

const STRIPE_SECRET_KEY = Deno.env.get("STRIPE_SECRET_KEY") || "";
const STRIPE_WEBHOOK_SECRET = Deno.env.get("STRIPE_WEBHOOK_SECRET") || "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

const stripe = new Stripe(STRIPE_SECRET_KEY, {
  apiVersion: "2023-10-16",
  httpClient: Stripe.createFetchHttpClient(),
});

// Função para verificar assinatura do webhook manualmente
async function verifyStripeSignature(body: string, signature: string, secret: string): Promise<any> {
  const parts = Object.fromEntries(signature.split(',').map(p => p.split('=')));
  const timestamp = parts.t;
  const expectedSignature = parts.v1;
  
  if (!timestamp || !expectedSignature) {
    throw new Error('Invalid signature format');
  }
  
  const payload = `${timestamp}.${body}`;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  
  const signature_buffer = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  const computed_signature = Array.from(new Uint8Array(signature_buffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  
  if (computed_signature !== expectedSignature) {
    throw new Error('Invalid signature');
  }
  
  return JSON.parse(body);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// Função para atualizar plano do profissional
async function updateProfessionalPlan(userId: string, planCode: string, planExpiresAt: string | null) {
  console.log(`Atualizando plano do profissional ${userId} para ${planCode}`);
  
  // Garantir que o código do plano esteja em minúsculo para corresponder à constraint do banco
  const normalizedPlanCode = planCode.toLowerCase();
  
  const { error } = await supabase
    .from('professionals')
    .update({ 
      plan: normalizedPlanCode,
      plan_expires_at: planExpiresAt,
      updated_at: new Date().toISOString()
    })
    .eq('user_id', userId);

  if (error) {
    console.error(`Erro ao atualizar plano do profissional:`, error);
  } else {
    console.log(`Plano do profissional atualizado com sucesso para ${normalizedPlanCode}`);
  }
}

// Função para processar checkout session concluída
async function handleCheckoutCompleted(session: any) {
  try {
    console.log('Processando checkout session concluída:', session.id);
    
    const customerId = session.customer;
    const subscriptionId = session.subscription;
    const clientReferenceId = session.client_reference_id;
    
    if (!customerId || !subscriptionId || !clientReferenceId) {
      console.error('Dados insuficientes na session:', { customerId, subscriptionId, clientReferenceId });
      return;
    }
    
    // Buscar detalhes da assinatura no Stripe
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    const priceId = subscription.items.data[0]?.price.id;
    
    // Mapear price_id para plan_code
    let planCode = 'FREE';
    switch (priceId) {
      case Deno.env.get('STRIPE_START_PRICE_ID'):
      case Deno.env.get('STRIPE_START_YEARLY_PRICE_ID'):
        planCode = 'START';
        break;
      case Deno.env.get('STRIPE_PRO_PRICE_ID'):
      case Deno.env.get('STRIPE_PRO_YEARLY_PRICE_ID'):
        planCode = 'PRO';
        break;
      case Deno.env.get('STRIPE_SUPER_PLUS_PRICE_ID'):
      case Deno.env.get('STRIPE_SUPER_PLUS_YEARLY_PRICE_ID'):
        planCode = 'SUPER_PLUS';
        break;
    }
    
    console.log(`Mapeamento do plano: ${priceId} -> ${planCode}`);
    
    // Buscar o plano no banco de dados
    const { data: plan, error: planError } = await supabase
      .from('plans')
      .select('id')
      .eq('code', planCode)
      .single();
    
    if (planError || !plan) {
      console.error('Erro ao buscar plano:', planError);
      return;
    }
    
    // Verificar se já existe uma assinatura para este usuário
    const { data: existingSubscription, error: checkError } = await supabase
      .from('subscriptions')
      .select('id')
      .eq('user_id', clientReferenceId)
      .single();
    
    if (existingSubscription) {
      // Atualizar assinatura existente
      const { error: updateError } = await supabase
        .from('subscriptions')
        .update({ 
          plan_id: plan.id,
          stripe_customer_id: customerId,
          stripe_subscription_id: subscriptionId,
          status: 'active'
        })
        .eq('user_id', clientReferenceId);
      
      if (updateError) {
        console.error('Erro ao atualizar assinatura:', updateError);
        return;
      }
    } else {
      // Criar nova assinatura
      const { error: insertError } = await supabase
        .from('subscriptions')
        .insert({ 
          user_id: clientReferenceId,
          plan_id: plan.id,
          stripe_customer_id: customerId,
          stripe_subscription_id: subscriptionId,
          status: 'active'
        });
      
      if (insertError) {
        console.error('Erro ao criar assinatura:', insertError);
        return;
      }
    }
    

    
    // Criar limites do plano
    const { error: limitsError } = await supabase.rpc('create_plan_limits_for_user', {
      p_user_id: clientReferenceId,
      p_plan_id: plan.id
    });
    
    if (limitsError) {
      console.error('Erro ao criar limites do plano:', limitsError);
    }

    // Atualizar plano do profissional
    const currentPeriodEnd = new Date(subscription.current_period_end * 1000).toISOString();
    await updateProfessionalPlan(clientReferenceId, planCode, currentPeriodEnd);
    
    console.log(`Checkout processado com sucesso para usuário: ${clientReferenceId}`);
  } catch (error) {
    console.error('Erro ao processar checkout:', error);
  }
}

// Função para processar atualização de assinatura
async function handleSubscriptionUpdated(subscription: any) {
  try {
    console.log('Processando atualização de assinatura:', subscription.id);
    
    const customerId = subscription.customer;
    const priceId = subscription.items.data[0]?.price.id;
    const status = subscription.status;
    
    // Mapear price_id para plan_code
    let planCode = 'FREE';
    switch (priceId) {
      case Deno.env.get('STRIPE_START_PRICE_ID'):
      case Deno.env.get('STRIPE_START_YEARLY_PRICE_ID'):
        planCode = 'START';
        break;
      case Deno.env.get('STRIPE_PRO_PRICE_ID'):
      case Deno.env.get('STRIPE_PRO_YEARLY_PRICE_ID'):
        planCode = 'PRO';
        break;
      case Deno.env.get('STRIPE_SUPER_PLUS_PRICE_ID'):
      case Deno.env.get('STRIPE_SUPER_PLUS_YEARLY_PRICE_ID'):
        planCode = 'SUPER_PLUS';
        break;
    }
    
    console.log(`Atualização do plano: ${priceId} -> ${planCode}, Status: ${status}`);
    
    // Buscar o plano no banco de dados
    const { data: plan, error: planError } = await supabase
      .from('plans')
      .select('id')
      .eq('code', planCode)
      .single();
    
    if (planError || !plan) {
      console.error('Erro ao buscar plano:', planError);
      return;
    }
    
    // Atualizar a assinatura
    const { error: updateError } = await supabase
      .from('subscriptions')
      .update({ 
        plan_id: plan.id,
        status: status
      })
      .eq('stripe_customer_id', customerId);
    
    if (updateError) {
      console.error('Erro ao atualizar assinatura:', updateError);
      return;
    }
    
    // Buscar a assinatura para criar limites
    const { data: subscription, error: subError } = await supabase
      .from('subscriptions')
      .select('user_id')
      .eq('stripe_customer_id', customerId)
      .single();
    
    if (subError || !subscription) {
      console.error('Erro ao buscar assinatura:', subError);
      return;
    }
    
    // Criar limites do plano
    const { error: limitsError } = await supabase.rpc('create_plan_limits_for_user', {
      p_user_id: subscription.user_id,
      p_plan_id: plan.id
    });
    
    if (limitsError) {
      console.error('Erro ao criar limites do plano:', limitsError);
    }

    // Atualizar plano do profissional
    const currentPeriodEnd = new Date(subscription.current_period_end * 1000).toISOString();
    await updateProfessionalPlan(subscription.user_id, planCode, currentPeriodEnd);
    
    console.log(`Assinatura atualizada com sucesso: ${subscription.id}`);
  } catch (error) {
    console.error('Erro ao processar atualização de assinatura:', error);
  }
}

// Função para processar pagamento bem-sucedido
async function handlePaymentSucceeded(invoice: any) {
  try {
    console.log('Processando pagamento bem-sucedido:', invoice.id);
    
    const customerId = invoice.customer;
    const subscriptionId = invoice.subscription;
    
    if (!subscriptionId) {
      console.log('Invoice não relacionada a assinatura, ignorando');
      return;
    }
    
    // Buscar detalhes atualizados da assinatura no Stripe para obter as datas do período
    const stripeSubscription = await stripe.subscriptions.retrieve(subscriptionId);
    const currentPeriodStart = new Date(stripeSubscription.current_period_start * 1000).toISOString();
    const currentPeriodEnd = new Date(stripeSubscription.current_period_end * 1000).toISOString();
    
    // Atualizar status e datas do período da assinatura
    const { error: updateError } = await supabase
      .from('subscriptions')
      .update({ 
        status: 'active',
        current_period_start: currentPeriodStart,
        current_period_end: currentPeriodEnd
      })
      .eq('stripe_customer_id', customerId);
    
    if (updateError) {
      console.error('Erro ao atualizar status da assinatura:', updateError);
      return;
    }
    
    console.log(`Pagamento processado com sucesso para customer: ${customerId}, período: ${currentPeriodStart} → ${currentPeriodEnd}`);
  } catch (error) {
    console.error('Erro ao processar pagamento:', error);
  }
}

// Função para processar falha no pagamento
async function handlePaymentFailed(invoice: any) {
  try {
    console.log('Processando falha no pagamento:', invoice.id);
    
    const customerId = invoice.customer;
    const subscriptionId = invoice.subscription;
    
    if (!subscriptionId) {
      console.log('Invoice não relacionada a assinatura, ignorando');
      return;
    }
    
    // Atualizar status da assinatura para past_due
    const { error: updateError } = await supabase
      .from('subscriptions')
      .update({ status: 'past_due' })
      .eq('stripe_customer_id', customerId);
    
    if (updateError) {
      console.error('Erro ao atualizar status da assinatura:', updateError);
      return;
    }
    
    console.log(`Falha no pagamento processada para customer: ${customerId}`);
  } catch (error) {
    console.error('Erro ao processar falha no pagamento:', error);
  }
}

// Função para processar cancelamento de assinatura
async function handleSubscriptionDeleted(subscription: any) {
  try {
    console.log('Processando cancelamento de assinatura:', subscription.id);
    
    const customerId = subscription.customer;
    
    // Buscar o plano gratuito
    const { data: freePlan, error: planError } = await supabase
      .from('plans')
      .select('id')
      .eq('code', 'FREE')
      .single();
    
    if (planError || !freePlan) {
      console.error('Erro ao buscar plano gratuito:', planError);
      return;
    }
    
    // Buscar dados da assinatura
    const { data: subscriptionData, error: subError } = await supabase
      .from('subscriptions')
      .select('user_id')
      .eq('stripe_customer_id', customerId)
      .single();
    
    if (subError || !subscriptionData) {
      console.error('Erro ao buscar dados da assinatura:', subError);
      return;
    }
    
    // Atualizar assinatura para plano gratuito
    const { error: updateError } = await supabase
      .from('subscriptions')
      .update({ 
        plan_id: freePlan.id,
        status: 'canceled',
        stripe_subscription_id: null
      })
      .eq('stripe_customer_id', customerId);
    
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

    // Atualizar plano do profissional para FREE
    await updateProfessionalPlan(subscriptionData.user_id, 'FREE', null);
    
    console.log(`Assinatura cancelada e usuário movido para plano gratuito: ${subscriptionData.user_id}`);
  } catch (error) {
    console.error('Erro ao processar cancelamento de assinatura:', error);
  }
}

serve(async (req: Request) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const signature = req.headers.get("stripe-signature");
    if (!signature) {
      return new Response("Assinatura não encontrada", { 
        status: 400,
        headers: corsHeaders 
      });
    }

    const body = await req.text();
    let event;

    try {
      event = await verifyStripeSignature(body, signature, STRIPE_WEBHOOK_SECRET);
    } catch (err) {
      console.error(`Webhook Error: ${err.message}`);
      return new Response(`Webhook Error: ${err.message}`, { 
        status: 400,
        headers: corsHeaders 
      });
    }

    console.log(`Evento recebido: ${event.type}`);

    // Registrar o evento no banco de dados
    const { error } = await supabase.rpc("register_webhook_event", {
      p_event_id: event.id,
      p_event_type: event.type,
      p_event_data: event.data,
    });

    if (error) {
      console.error(`Erro ao registrar evento: ${error.message}`);
      return new Response(`Erro ao registrar evento: ${error.message}`, { 
        status: 500,
        headers: corsHeaders 
      });
    }

    // Processar eventos específicos
    switch (event.type) {
      case "checkout.session.completed":
        await handleCheckoutCompleted(event.data.object as any);
        break;
      case "customer.subscription.created":
        console.log(`Processando evento de assinatura criada: ${event.type}`);
        // Não processar mudanças de plano aqui - aguardar confirmação de pagamento
        break;
      case "customer.subscription.updated":
        await handleSubscriptionUpdated(event.data.object as any);
        break;
      case "customer.subscription.deleted":
        await handleSubscriptionDeleted(event.data.object as any);
        break;
      case "invoice.payment_succeeded":
      case "invoice_payment.paid": // Adicionar suporte para este evento
        await handlePaymentSucceeded(event.data.object as any);
        break;
      case "invoice.payment_failed":
        await handlePaymentFailed(event.data.object as any);
        break;
      default:
        console.log(`Evento não processado: ${event.type}`);
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { 
        "Content-Type": "application/json",
        ...corsHeaders
      },
      status: 200,
    });
  } catch (err) {
    console.error(`Erro no webhook: ${err.message}`);
    return new Response(`Erro no webhook: ${err.message}`, { 
      status: 500,
      headers: corsHeaders
    });
  }
});