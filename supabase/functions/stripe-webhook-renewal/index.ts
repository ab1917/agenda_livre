import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@14.25.0?target=deno";

const STRIPE_SECRET_KEY = Deno.env.get("STRIPE_SECRET_KEY") || "";
const STRIPE_WEBHOOK_SECRET = Deno.env.get("STRIPE_WEBHOOK_SECRET") || "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

const stripe = new Stripe(STRIPE_SECRET_KEY, {
  apiVersion: "2023-10-16",
  httpClient: Stripe.createFetchHttpClient(),
});

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// Função para verificar assinatura do webhook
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

// Função para processar checkout session concluída (primeira assinatura)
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
    
    // Mapear price_id para plan_code e determinar billing_period
    let planCode = 'FREE';
    let billingPeriod = 'monthly';
    
    switch (priceId) {
      case Deno.env.get('STRIPE_START_PRICE_ID'):
        planCode = 'START';
        billingPeriod = 'monthly';
        break;
      case Deno.env.get('STRIPE_START_YEARLY_PRICE_ID'):
        planCode = 'START';
        billingPeriod = 'yearly';
        break;
      case Deno.env.get('STRIPE_PRO_PRICE_ID'):
        planCode = 'PRO';
        billingPeriod = 'monthly';
        break;
      case Deno.env.get('STRIPE_PRO_YEARLY_PRICE_ID'):
        planCode = 'PRO';
        billingPeriod = 'yearly';
        break;
      case Deno.env.get('STRIPE_SUPER_PLUS_PRICE_ID'):
        planCode = 'SUPER_PLUS';
        billingPeriod = 'monthly';
        break;
      case Deno.env.get('STRIPE_SUPER_PLUS_YEARLY_PRICE_ID'):
        planCode = 'SUPER_PLUS';
        billingPeriod = 'yearly';
        break;
    }
    
    console.log(`Mapeamento: ${priceId} -> ${planCode} (${billingPeriod})`);
    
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
    
    // Calcular datas do período
    const currentPeriodStart = new Date(subscription.current_period_start * 1000);
    const currentPeriodEnd = new Date(subscription.current_period_end * 1000);
    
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
          status: 'active',
          billing_period: billingPeriod,
          current_period_start: currentPeriodStart.toISOString(),
          current_period_end: currentPeriodEnd.toISOString(),
          next_billing_date: currentPeriodEnd.toISOString(),
          auto_renewal: true,
          cancel_at_period_end: false,
          last_payment_date: new Date().toISOString(),
          failed_payment_count: 0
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
          status: 'active',
          billing_period: billingPeriod,
          current_period_start: currentPeriodStart.toISOString(),
          current_period_end: currentPeriodEnd.toISOString(),
          next_billing_date: currentPeriodEnd.toISOString(),
          auto_renewal: true,
          cancel_at_period_end: false,
          last_payment_date: new Date().toISOString(),
          failed_payment_count: 0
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
    
    console.log(`Checkout processado com sucesso para usuário: ${clientReferenceId}`);
  } catch (error) {
    console.error('Erro ao processar checkout:', error);
  }
}

// Função para processar pagamento recorrente bem-sucedido
async function handleInvoicePaymentSucceeded(invoice: any) {
  try {
    console.log('Processando pagamento recorrente bem-sucedido:', invoice.id);
    
    const subscriptionId = invoice.subscription;
    const customerId = invoice.customer;
    const amount = invoice.amount_paid / 100; // Converter de centavos
    const currency = invoice.currency.toUpperCase();
    
    if (!subscriptionId) {
      console.log('Invoice não relacionada a assinatura, ignorando');
      return;
    }
    
    // Buscar detalhes da assinatura no Stripe
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    const priceId = subscription.items.data[0]?.price.id;
    
    // Determinar período de cobrança
    let billingPeriod = 'monthly';
    if (priceId?.includes('yearly') || 
        priceId === Deno.env.get('STRIPE_START_YEARLY_PRICE_ID') ||
        priceId === Deno.env.get('STRIPE_PRO_YEARLY_PRICE_ID') ||
        priceId === Deno.env.get('STRIPE_SUPER_PLUS_YEARLY_PRICE_ID')) {
      billingPeriod = 'yearly';
    }
    
    // Processar pagamento recorrente usando a função do banco
    const { data: result, error: processError } = await supabase.rpc('process_recurring_payment', {
      p_stripe_invoice_id: invoice.id,
      p_stripe_subscription_id: subscriptionId,
      p_amount: amount,
      p_currency: currency,
      p_status: 'succeeded',
      p_payment_method_type: 'card',
      p_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
      p_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
      p_invoice_url: invoice.hosted_invoice_url,
      p_receipt_url: invoice.receipt_url
    });
    
    if (processError) {
      console.error('Erro ao processar pagamento recorrente:', processError);
      return;
    }
    
    console.log('Pagamento recorrente processado com sucesso:', result);
  } catch (error) {
    console.error('Erro ao processar pagamento recorrente:', error);
  }
}

// Função para processar falha no pagamento
async function handleInvoicePaymentFailed(invoice: any) {
  try {
    console.log('Processando falha no pagamento:', invoice.id);
    
    const subscriptionId = invoice.subscription;
    const customerId = invoice.customer;
    const amount = invoice.amount_due / 100;
    const currency = invoice.currency.toUpperCase();
    
    if (!subscriptionId) {
      console.log('Invoice não relacionada a assinatura, ignorando');
      return;
    }
    
    // Processar falha de pagamento
    const { data: result, error: processError } = await supabase.rpc('process_recurring_payment', {
      p_stripe_invoice_id: invoice.id,
      p_stripe_subscription_id: subscriptionId,
      p_amount: amount,
      p_currency: currency,
      p_status: 'failed',
      p_payment_method_type: 'card'
    });
    
    if (processError) {
      console.error('Erro ao processar falha de pagamento:', processError);
      return;
    }
    
    // Registrar tentativa de renovação falhada
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('id, user_id, failed_payment_count')
      .eq('stripe_subscription_id', subscriptionId)
      .single();
    
    if (subscription) {
      await supabase
        .from('subscription_renewal_attempts')
        .insert({
          subscription_id: subscription.id,
          user_id: subscription.user_id,
          attempt_number: subscription.failed_payment_count + 1,
          stripe_invoice_id: invoice.id,
          amount: amount,
          currency: currency,
          status: 'failed',
          failure_reason: invoice.last_finalization_error?.message || 'Payment failed'
        });
    }
    
    console.log('Falha no pagamento processada:', result);
  } catch (error) {
    console.error('Erro ao processar falha no pagamento:', error);
  }
}

// Função para processar atualização de assinatura
async function handleSubscriptionUpdated(subscription: any) {
  try {
    console.log('Processando atualização de assinatura:', subscription.id);
    
    const customerId = subscription.customer;
    const status = subscription.status;
    const cancelAtPeriodEnd = subscription.cancel_at_period_end;
    const canceledAt = subscription.canceled_at ? new Date(subscription.canceled_at * 1000) : null;
    const currentPeriodStart = new Date(subscription.current_period_start * 1000);
    const currentPeriodEnd = new Date(subscription.current_period_end * 1000);
    
    // Atualizar a assinatura no banco
    const { error: updateError } = await supabase
      .from('subscriptions')
      .update({ 
        status: status,
        cancel_at_period_end: cancelAtPeriodEnd,
        canceled_at: canceledAt?.toISOString(),
        current_period_start: currentPeriodStart.toISOString(),
        current_period_end: currentPeriodEnd.toISOString(),
        next_billing_date: cancelAtPeriodEnd ? null : currentPeriodEnd.toISOString(),
        auto_renewal: !cancelAtPeriodEnd,
        updated_at: new Date().toISOString()
      })
      .eq('stripe_subscription_id', subscription.id);
    
    if (updateError) {
      console.error('Erro ao atualizar assinatura:', updateError);
      return;
    }
    
    console.log(`Assinatura atualizada: ${subscription.id} - Status: ${status}`);
  } catch (error) {
    console.error('Erro ao processar atualização de assinatura:', error);
  }
}

// Função para processar cancelamento de assinatura
async function handleSubscriptionDeleted(subscription: any) {
  try {
    console.log('Processando cancelamento de assinatura:', subscription.id);
    
    const customerId = subscription.customer;
    
    // Cancelar assinatura usando a função do banco
    const { data: subscriptionData } = await supabase
      .from('subscriptions')
      .select('id')
      .eq('stripe_subscription_id', subscription.id)
      .single();
    
    if (subscriptionData) {
      const { data: result, error: cancelError } = await supabase.rpc('cancel_subscription', {
        p_subscription_id: subscriptionData.id,
        p_cancel_immediately: true,
        p_reason: 'Canceled via Stripe'
      });
      
      if (cancelError) {
        console.error('Erro ao cancelar assinatura:', cancelError);
        return;
      }
      
      console.log('Assinatura cancelada com sucesso:', result);
    }
  } catch (error) {
    console.error('Erro ao processar cancelamento de assinatura:', error);
  }
}

serve(async (req: Request) => {
  try {
    const signature = req.headers.get("stripe-signature");
    if (!signature) {
      return new Response("Assinatura não encontrada", { status: 400 });
    }

    const body = await req.text();
    let event;

    try {
      event = await verifyStripeSignature(body, signature, STRIPE_WEBHOOK_SECRET);
    } catch (err) {
      console.error(`Webhook Error: ${err.message}`);
      return new Response(`Webhook Error: ${err.message}`, { status: 400 });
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
    }

    // Processar eventos específicos
    switch (event.type) {
      case "checkout.session.completed":
        await handleCheckoutCompleted(event.data.object as any);
        break;
      case "invoice.payment_succeeded":
        await handleInvoicePaymentSucceeded(event.data.object as any);
        break;
      case "invoice.payment_failed":
        await handleInvoicePaymentFailed(event.data.object as any);
        break;
      case "customer.subscription.updated":
        await handleSubscriptionUpdated(event.data.object as any);
        break;
      case "customer.subscription.deleted":
        await handleSubscriptionDeleted(event.data.object as any);
        break;
      case "customer.subscription.created":
        console.log(`Assinatura criada: ${event.data.object.id} - Aguardando confirmação de pagamento`);
        break;
      default:
        console.log(`Evento não processado: ${event.type}`);
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { "Content-Type": "application/json" },
      status: 200,
    });
  } catch (err) {
    console.error(`Erro no webhook: ${err.message}`);
    return new Response(`Erro no webhook: ${err.message}`, { status: 500 });
  }
});