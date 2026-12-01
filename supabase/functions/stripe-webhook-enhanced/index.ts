import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@14.25.0?target=deno";
import { renewBillingCycle, updateExistingCycle } from "./renew-cycle.ts";

const STRIPE_SECRET_KEY = Deno.env.get("STRIPE_SECRET_KEY") || "";
const STRIPE_WEBHOOK_SECRET = Deno.env.get("STRIPE_WEBHOOK_SECRET") || "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

const stripe = new Stripe(STRIPE_SECRET_KEY, {
  apiVersion: "2023-10-16",
  httpClient: Stripe.createFetchHttpClient(),
});

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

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

// Função para mapear price_id para plan_code
function mapPriceIdToPlanCode(priceId: string): string {
  switch (priceId) {
    case Deno.env.get('STRIPE_START_PRICE_ID'):
    case Deno.env.get('STRIPE_START_YEARLY_PRICE_ID'):
      return 'START';
    case Deno.env.get('STRIPE_PRO_PRICE_ID'):
    case Deno.env.get('STRIPE_PRO_YEARLY_PRICE_ID'):
      return 'PRO';
    case Deno.env.get('STRIPE_SUPER_PLUS_PRICE_ID'):
    case Deno.env.get('STRIPE_SUPER_PLUS_YEARLY_PRICE_ID'):
      return 'SUPER_PLUS';
    default:
      console.warn(`Price ID não mapeado: ${priceId}, usando plano FREE`);
      return 'FREE';
  }
}

// Função para buscar plano por código
async function getPlanByCode(planCode: string) {
  const { data: plan, error } = await supabase
    .from('plans')
    .select('id, code, name')
    .eq('code', planCode)
    .single();
  
  if (error) {
    console.error(`Erro ao buscar plano ${planCode}:`, error);
    throw new Error(`Plano ${planCode} não encontrado`);
  }
  
  return plan;
}

// Função para buscar ou criar assinatura por stripe_customer_id
async function findSubscriptionByCustomerId(customerId: string) {
  const { data: subscription, error } = await supabase
    .from('subscriptions')
    .select('id, user_id, plan_id, status')
    .eq('stripe_customer_id', customerId)
    .single();
  
  if (error && error.code !== 'PGRST116') { // PGRST116 = not found
    console.error('Erro ao buscar assinatura por customer_id:', error);
    throw error;
  }
  
  return subscription;
}

// Função para buscar assinatura por subscription_id (fallback)
async function findSubscriptionBySubscriptionId(subscriptionId: string) {
  const { data: subscription, error } = await supabase
    .from('subscriptions')
    .select('id, user_id, plan_id, status, stripe_customer_id')
    .eq('stripe_subscription_id', subscriptionId)
    .single();
  
  if (error && error.code !== 'PGRST116') {
    console.error('Erro ao buscar assinatura por subscription_id:', error);
    throw error;
  }
  
  return subscription;
}

// Função para atualizar assinatura com logs detalhados
async function updateSubscription(subscriptionId: string, updates: any, identifier: string) {
  console.log(`Atualizando assinatura ${identifier}:`, updates);
  
  const { data, error } = await supabase
    .from('subscriptions')
    .update(updates)
    .eq('id', subscriptionId)
    .select('id, user_id, plan_id')
    .single();
  
  if (error) {
    console.error(`Erro ao atualizar assinatura ${identifier}:`, error);
    throw error;
  }
  
  console.log(`Assinatura ${identifier} atualizada com sucesso:`, data);
  return data;
}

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
    // Não lançar erro para não falhar o webhook se apenas a atualização do profissional falhar
  } else {
    console.log(`Plano do profissional atualizado com sucesso para ${normalizedPlanCode}`);
  }
}

// Função para criar/renovar limites de plano com logs
async function createPlanLimits(userId: string, planId: string, periodStart: Date, periodEnd: Date, context: string) {
  console.log(`Criando/renovando limites de plano para usuário ${userId} no contexto: ${context}`);
  
  // renewBillingCycle agora lança erro em caso de falha,
  // o que faz o webhook retornar 500 e o Stripe reenviar o evento
  await renewBillingCycle(supabase, {
    userId,
    planId,
    periodStart,
    periodEnd
  });
  
  console.log(`Limites de plano criados/renovados com sucesso (${context})`);
}

// Função para processar checkout session concluída
async function handleCheckoutCompleted(session: any) {
  try {
    console.log('=== PROCESSANDO CHECKOUT CONCLUÍDO ===');
    console.log('Session ID:', session.id);
    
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
    
    if (!priceId) {
      console.error('Price ID não encontrado na assinatura do Stripe');
      return;
    }
    
    const planCode = mapPriceIdToPlanCode(priceId);
    const plan = await getPlanByCode(planCode);
    
    console.log(`Mapeamento: ${priceId} → ${planCode} (${plan.id})`);
    
    // Calcular data de expiração (current_period_end vem em segundos)
    const currentPeriodStart = new Date(subscription.current_period_start * 1000);
    const currentPeriodEnd = new Date(subscription.current_period_end * 1000);

    // Verificar se já existe uma assinatura para este usuário
    const { data: existingSubscription, error: checkError } = await supabase
      .from('subscriptions')
      .select('id, plan_id')
      .eq('user_id', clientReferenceId)
      .single();
    
    if (existingSubscription) {
      // Atualizar assinatura existente
      const updatedSub = await updateSubscription(existingSubscription.id, {
        plan_id: plan.id,
        stripe_customer_id: customerId,
        stripe_subscription_id: subscriptionId,
        status: 'active',
        current_period_start: currentPeriodStart.toISOString(),
        current_period_end: currentPeriodEnd.toISOString()
      }, `checkout-update-${session.id}`);
      
      await createPlanLimits(clientReferenceId, plan.id, currentPeriodStart, currentPeriodEnd, `checkout-update-${planCode}`);
      await updateProfessionalPlan(clientReferenceId, planCode, currentPeriodEnd.toISOString());
    } else {
      // Criar nova assinatura
      const { data: newSub, error: insertError } = await supabase
        .from('subscriptions')
        .insert({ 
          user_id: clientReferenceId,
          plan_id: plan.id,
          stripe_customer_id: customerId,
          stripe_subscription_id: subscriptionId,
          status: 'active',
          current_period_start: currentPeriodStart.toISOString(),
          current_period_end: currentPeriodEnd.toISOString()
        })
        .select('id')
        .single();
      
      if (insertError) {
        console.error('Erro ao criar assinatura:', insertError);
        throw insertError;
      }
      
      console.log('Nova assinatura criada:', newSub.id);
      await createPlanLimits(clientReferenceId, plan.id, currentPeriodStart, currentPeriodEnd, `checkout-new-${planCode}`);
      await updateProfessionalPlan(clientReferenceId, planCode, currentPeriodEnd.toISOString());
    }

    // Registrar pagamento com valor real cobrado (respeitando cupons/descontos)
    try {
      const latestInvoiceId = subscription.latest_invoice;
      if (latestInvoiceId) {
        const invoice = typeof latestInvoiceId === 'string'
          ? await stripe.invoices.retrieve(latestInvoiceId)
          : latestInvoiceId;
        const amountPaid = invoice.amount_paid ?? 0;
        const paymentIntentId = typeof invoice.payment_intent === 'string'
          ? invoice.payment_intent
          : invoice.payment_intent?.id ?? `checkout_${session.id}`;

        const { error: paymentError } = await supabase
          .from('stripe_payments')
          .upsert({
            user_id: clientReferenceId,
            stripe_payment_intent_id: paymentIntentId,
            stripe_subscription_id: subscriptionId,
            stripe_customer_id: customerId,
            amount_cents: amountPaid,
            currency: invoice.currency || 'brl',
            status: 'succeeded',
            plan_name: plan.name || planCode,
            billing_period: 'monthly',
            payment_date: new Date(invoice.status_transitions?.paid_at ? invoice.status_transitions.paid_at * 1000 : Date.now()).toISOString(),
            period_start: currentPeriodStart.toISOString(),
            period_end: currentPeriodEnd.toISOString(),
            next_billing_date: currentPeriodEnd.toISOString(),
            stripe_metadata: {
              invoice_id: invoice.id,
              discount_applied: (invoice.total_discount_amounts?.length ?? 0) > 0,
              original_amount: invoice.subtotal,
              discount_amount: invoice.total_discount_amounts?.reduce((s: number, d: any) => s + d.amount, 0) ?? 0
            }
          }, { onConflict: 'stripe_payment_intent_id' });

        if (paymentError) {
          console.error('Erro ao registrar pagamento:', paymentError);
        } else {
          console.log(`✅ Pagamento registrado: R$ ${(amountPaid / 100).toFixed(2)} (com descontos aplicados)`);
        }
      }
    } catch (payErr) {
      console.error('Erro ao buscar invoice para registro de pagamento:', payErr);
    }

    console.log(`✅ Checkout processado com sucesso para usuário: ${clientReferenceId}`);
  } catch (error) {
    console.error('❌ Erro ao processar checkout:', error);
    throw error;
  }
}

// Função para processar atualização de assinatura (upgrades/downgrades)
async function handleSubscriptionUpdated(subscription: any) {
  try {
    console.log('=== PROCESSANDO ATUALIZAÇÃO DE ASSINATURA ===');
    console.log('Subscription ID:', subscription.id);
    
    const customerId = subscription.customer;
    const priceId = subscription.items.data[0]?.price.id;
    const status = subscription.status;
    
    if (!priceId) {
      console.error('Price ID não encontrado na atualização de assinatura');
      return;
    }
    
    const planCode = mapPriceIdToPlanCode(priceId);
    const plan = await getPlanByCode(planCode);
    
    console.log(`Atualização: ${priceId} → ${planCode} (${plan.id}), Status: ${status}`);
    
    // Buscar assinatura existente (primeiro por customer_id, depois por subscription_id)
    let existingSubscription = await findSubscriptionByCustomerId(customerId);
    
    if (!existingSubscription) {
      console.log('Assinatura não encontrada por customer_id, tentando por subscription_id...');
      existingSubscription = await findSubscriptionBySubscriptionId(subscription.id);
    }
    
    if (!existingSubscription) {
      console.error('Assinatura não encontrada no banco de dados para atualização');
      return;
    }
    
    // Verificar se houve mudança de plano
    const { data: currentPlan, error: currentPlanError } = await supabase
      .from('plans')
      .select('code')
      .eq('id', existingSubscription.plan_id)
      .single();
    
    if (currentPlanError) {
      console.error('Erro ao buscar plano atual:', currentPlanError);
    } else {
      const isUpgrade = ['FREE', 'START', 'PRO', 'SUPER_PLUS'].indexOf(planCode) > 
                       ['FREE', 'START', 'PRO', 'SUPER_PLUS'].indexOf(currentPlan.code);
      const isDowngrade = ['FREE', 'START', 'PRO', 'SUPER_PLUS'].indexOf(planCode) < 
                         ['FREE', 'START', 'PRO', 'SUPER_PLUS'].indexOf(currentPlan.code);
      
      if (isUpgrade) {
        console.log(`🔼 UPGRADE detectado: ${currentPlan.code} → ${planCode}`);
      } else if (isDowngrade) {
        console.log(`🔽 DOWNGRADE detectado: ${currentPlan.code} → ${planCode}`);
      } else {
        console.log(`🔄 Atualização de status: ${currentPlan.code} (${status})`);
      }
    }
    
    // Atualizar a assinatura
    const currentPeriodStart = new Date(subscription.current_period_start * 1000);
    const currentPeriodEnd = new Date(subscription.current_period_end * 1000);
    
    const updatedSub = await updateSubscription(existingSubscription.id, {
      plan_id: plan.id,
      status: status,
      stripe_customer_id: customerId, // Garantir que o customer_id está sempre atualizado
      stripe_subscription_id: subscription.id, // Garantir que o subscription_id está sempre atualizado
      current_period_start: currentPeriodStart.toISOString(),
      current_period_end: currentPeriodEnd.toISOString()
    }, `update-${subscription.id}`);
    
    // Criar novos limites do plano
    await createPlanLimits(existingSubscription.user_id, plan.id, currentPeriodStart, currentPeriodEnd, `update-${planCode}`);
    await updateProfessionalPlan(existingSubscription.user_id, planCode, currentPeriodEnd.toISOString());
    
    // REGISTRAR PAGAMENTO se houver mudança de plano (upgrade/downgrade)
    if (currentPlan && currentPlan.code !== planCode) {
      console.log('💳 Registrando mudança de plano na tabela stripe_payments...');
      
      // Buscar invoice mais recente para obter detalhes do pagamento
      try {
        const latestInvoiceId = subscription.latest_invoice;
        if (latestInvoiceId) {
          const invoice = typeof latestInvoiceId === 'string'
            ? await stripe.invoices.retrieve(latestInvoiceId)
            : latestInvoiceId;
          
          const amountPaid = invoice.amount_paid ?? 0;
          const paymentIntentId = typeof invoice.payment_intent === 'string'
            ? invoice.payment_intent
            : invoice.payment_intent?.id ?? `sub_update_${subscription.id}`;

          const { error: paymentError } = await supabase
            .from('stripe_payments')
            .upsert({
              user_id: existingSubscription.user_id,
              stripe_payment_intent_id: paymentIntentId,
              stripe_subscription_id: subscription.id,
              stripe_customer_id: customerId,
              amount_cents: amountPaid,
              currency: invoice.currency || 'brl',
              status: 'succeeded',
              plan_name: plan.name || planCode,
              billing_period: subscription.items.data[0]?.price.recurring?.interval === 'year' ? 'yearly' : 'monthly',
              payment_date: new Date(invoice.status_transitions?.paid_at ? invoice.status_transitions.paid_at * 1000 : Date.now()).toISOString(),
              period_start: currentPeriodStart.toISOString(),
              period_end: currentPeriodEnd.toISOString(),
              next_billing_date: currentPeriodEnd.toISOString(),
              stripe_metadata: {
                invoice_id: invoice.id,
                upgrade_from: currentPlan.code,
                upgrade_to: planCode
              }
            }, { onConflict: 'stripe_payment_intent_id' });

          if (paymentError) {
            console.error('❌ Erro ao registrar pagamento de upgrade:', paymentError);
          } else {
            console.log(`✅ Pagamento de upgrade registrado: ${currentPlan.code} → ${planCode}`);
          }
        }
      } catch (invoiceErr) {
        console.error('⚠️  Erro ao buscar invoice para registro de pagamento:', invoiceErr);
      }
    }
    
    console.log(`✅ Assinatura atualizada com sucesso: ${existingSubscription.id}`);
  } catch (error) {
    console.error('❌ Erro ao processar atualização de assinatura:', error);
    throw error;
  }
}

// Função para processar pagamento bem-sucedido
async function handlePaymentSucceeded(invoice: any) {
  try {
    console.log('=== PROCESSANDO PAGAMENTO BEM-SUCEDIDO ===');
    console.log('Invoice ID:', invoice.id);
    
    const customerId = invoice.customer;
    const subscriptionId = invoice.subscription;
    
    if (!subscriptionId) {
      console.log('Invoice não relacionada a assinatura, ignorando');
      return;
    }
    
    // Buscar detalhes da assinatura no Stripe para obter as datas do período
    const stripeSubscription = await stripe.subscriptions.retrieve(subscriptionId);
    const currentPeriodStart = new Date(stripeSubscription.current_period_start * 1000);
    const currentPeriodEnd = new Date(stripeSubscription.current_period_end * 1000);
    const priceId = stripeSubscription.items.data[0]?.price.id;
    
    if (!priceId) {
      console.error('Price ID não encontrado na assinatura');
      return;
    }
    
    const planCode = mapPriceIdToPlanCode(priceId);
    const plan = await getPlanByCode(planCode);
    
    // Buscar assinatura
    let subscription = await findSubscriptionByCustomerId(customerId);
    
    if (!subscription) {
      subscription = await findSubscriptionBySubscriptionId(subscriptionId);
    }
    
    if (!subscription) {
      console.error('Assinatura não encontrada para pagamento bem-sucedido');
      return;
    }
    
    // Atualizar status da assinatura para ativa
    await updateSubscription(subscription.id, { 
      status: 'active',
      stripe_customer_id: customerId,
      stripe_subscription_id: subscriptionId,
      current_period_start: currentPeriodStart.toISOString(),
      current_period_end: currentPeriodEnd.toISOString()
    }, `payment-success-${invoice.id}`);
    
    // RENOVAR O CICLO DE COBRANÇA
    console.log('🔄 Renovando ciclo de cobrança após pagamento bem-sucedido...');
    await createPlanLimits(subscription.user_id, plan.id, currentPeriodStart, currentPeriodEnd, `payment-renewal-${planCode}`);
    await updateProfessionalPlan(subscription.user_id, planCode, currentPeriodEnd.toISOString());
    
    // REGISTRAR PAGAMENTO NA TABELA stripe_payments
    console.log('💳 Registrando pagamento na tabela stripe_payments...');
    const amountPaid = invoice.amount_paid ?? 0;
    const paymentIntentId = typeof invoice.payment_intent === 'string'
      ? invoice.payment_intent
      : invoice.payment_intent?.id ?? `invoice_${invoice.id}`;

    const { error: paymentError } = await supabase
      .from('stripe_payments')
      .upsert({
        user_id: subscription.user_id,
        stripe_payment_intent_id: paymentIntentId,
        stripe_subscription_id: subscriptionId,
        stripe_customer_id: customerId,
        amount_cents: amountPaid,
        currency: invoice.currency || 'brl',
        status: 'succeeded',
        plan_name: plan.name || planCode,
        billing_period: stripeSubscription.items.data[0]?.price.recurring?.interval === 'year' ? 'yearly' : 'monthly',
        payment_date: new Date(invoice.status_transitions?.paid_at ? invoice.status_transitions.paid_at * 1000 : Date.now()).toISOString(),
        period_start: currentPeriodStart.toISOString(),
        period_end: currentPeriodEnd.toISOString(),
        next_billing_date: currentPeriodEnd.toISOString(),
        stripe_metadata: {
          invoice_id: invoice.id,
          discount_applied: (invoice.total_discount_amounts?.length ?? 0) > 0,
          original_amount: invoice.subtotal,
          discount_amount: invoice.total_discount_amounts?.reduce((s: number, d: any) => s + d.amount, 0) ?? 0
        }
      }, { onConflict: 'stripe_payment_intent_id' });

    if (paymentError) {
      console.error('❌ Erro ao registrar pagamento:', paymentError);
    } else {
      console.log(`✅ Pagamento registrado: R$ ${(amountPaid / 100).toFixed(2)}`);
    }
    
    console.log(`✅ Pagamento processado e ciclo renovado com sucesso para customer: ${customerId}`);
  } catch (error) {
    console.error('❌ Erro ao processar pagamento:', error);
    throw error;
  }
}

// Função para processar falha no pagamento
async function handlePaymentFailed(invoice: any) {
  try {
    console.log('=== PROCESSANDO FALHA NO PAGAMENTO ===');
    console.log('Invoice ID:', invoice.id);
    
    const customerId = invoice.customer;
    const subscriptionId = invoice.subscription;
    
    if (!subscriptionId) {
      console.log('Invoice não relacionada a assinatura, ignorando');
      return;
    }
    
    // Buscar assinatura
    let subscription = await findSubscriptionByCustomerId(customerId);
    
    if (!subscription) {
      subscription = await findSubscriptionBySubscriptionId(subscriptionId);
    }
    
    if (!subscription) {
      console.error('Assinatura não encontrada para falha no pagamento');
      return;
    }
    
    // Atualizar status da assinatura para past_due
    await updateSubscription(subscription.id, { 
      status: 'past_due',
      stripe_customer_id: customerId,
      stripe_subscription_id: subscriptionId
    }, `payment-failed-${invoice.id}`);
    
    console.log(`⚠️ Falha no pagamento processada para customer: ${customerId}`);
  } catch (error) {
    console.error('❌ Erro ao processar falha no pagamento:', error);
    throw error;
  }
}

// Função para processar cancelamento de assinatura
async function handleSubscriptionDeleted(subscription: any) {
  try {
    console.log('=== PROCESSANDO CANCELAMENTO DE ASSINATURA ===');
    console.log('Subscription ID:', subscription.id);
    
    const customerId = subscription.customer;
    
    // Buscar o plano gratuito
    const freePlan = await getPlanByCode('FREE');
    
    // Buscar assinatura
    let existingSubscription = await findSubscriptionByCustomerId(customerId);
    
    if (!existingSubscription) {
      existingSubscription = await findSubscriptionBySubscriptionId(subscription.id);
    }
    
    if (!existingSubscription) {
      console.error('Assinatura não encontrada para cancelamento');
      return;
    }
    
    // Calcular período do plano gratuito (30 dias a partir de agora)
    const now = new Date();
    const periodEnd = new Date(now);
    periodEnd.setDate(periodEnd.getDate() + 30);
    
    // Atualizar assinatura para plano gratuito
    await updateSubscription(existingSubscription.id, {
      plan_id: freePlan.id,
      status: 'canceled',
      stripe_subscription_id: null,
      current_period_start: now.toISOString(),
      current_period_end: periodEnd.toISOString()
    }, `cancel-${subscription.id}`);
    
    // Criar limites do plano gratuito
    await createPlanLimits(existingSubscription.user_id, freePlan.id, now, periodEnd, 'cancel-FREE');
    await updateProfessionalPlan(existingSubscription.user_id, 'FREE', null);
    
    console.log(`✅ Assinatura cancelada e usuário movido para plano gratuito: ${existingSubscription.user_id}`);
  } catch (error) {
    console.error('❌ Erro ao processar cancelamento de assinatura:', error);
    throw error;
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

    console.log(`\n🎯 EVENTO RECEBIDO: ${event.type} (${event.id})`);
    console.log('=' .repeat(60));

    // Registrar o evento no banco de dados
    const { error } = await supabase.rpc("register_webhook_event", {
      p_event_id: event.id,
      p_event_type: event.type,
      p_event_data: event.data,
    });

    if (error) {
      console.error(`Erro ao registrar evento: ${error.message}`);
      return new Response(`Erro ao registrar evento: ${error.message}`, { status: 500 });
    }

    // Processar eventos específicos
    try {
      switch (event.type) {
        case "checkout.session.completed":
          await handleCheckoutCompleted(event.data.object as any);
          break;
        case "customer.subscription.created":
          console.log(`📝 Processando evento de assinatura criada: ${event.type}`);
          // Não processar mudanças de plano aqui - aguardar confirmação de pagamento
          break;
        case "customer.subscription.updated":
          await handleSubscriptionUpdated(event.data.object as any);
          break;
        case "customer.subscription.deleted":
          await handleSubscriptionDeleted(event.data.object as any);
          break;
        case "invoice.payment_succeeded":
          await handlePaymentSucceeded(event.data.object as any);
          break;
        case "invoice.payment_failed":
          await handlePaymentFailed(event.data.object as any);
          break;
        default:
          console.log(`ℹ️ Evento não processado: ${event.type}`);
      }
      
      console.log(`✅ Evento ${event.type} processado com sucesso`);
    } catch (processingError) {
      console.error(`❌ Erro ao processar evento ${event.type}:`, processingError);
      // Retornar erro 500 para que o Stripe reenvie o evento
      return new Response(`Erro ao processar evento: ${processingError.message}`, { status: 500 });
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { "Content-Type": "application/json" },
      status: 200,
    });
  } catch (err) {
    console.error(`❌ Erro geral no webhook: ${err.message}`);
    return new Response(`Erro no webhook: ${err.message}`, { status: 500 });
  }
});