const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Simular a lógica corrigida da Edge Function
async function handleCheckoutCompleted(session) {
  try {
    console.log('🔄 Processando checkout session concluída:', session.id);
    
    const customerId = session.customer;
    const subscriptionId = session.subscription;
    const clientReferenceId = session.client_reference_id;
    
    if (!customerId || !subscriptionId || !clientReferenceId) {
      console.error('❌ Dados insuficientes na session:', { customerId, subscriptionId, clientReferenceId });
      return;
    }
    
    console.log('📋 Dados extraídos:');
    console.log(`- Customer ID: ${customerId}`);
    console.log(`- Subscription ID: ${subscriptionId}`);
    console.log(`- Client Reference ID: ${clientReferenceId}`);
    
    // Para este teste, vamos assumir que é o plano START (price_1RfWk0E6J8OSZPHghr0N7YMy)
    const priceId = process.env.STRIPE_START_PRICE_ID;
    
    // Mapear price_id para plan_code
    let planCode = 'FREE';
    switch (priceId) {
      case process.env.STRIPE_START_PRICE_ID:
        planCode = 'START';
        break;
      case process.env.STRIPE_PRO_PRICE_ID:
        planCode = 'PRO';
        break;
      case process.env.STRIPE_SUPER_PLUS_PRICE_ID:
        planCode = 'SUPER_PLUS';
        break;
    }
    
    console.log(`🎯 Mapeamento do plano: ${priceId} -> ${planCode}`);
    
    // Buscar o plano no banco de dados
    const { data: plan, error: planError } = await supabase
      .from('plans')
      .select('id, name')
      .eq('code', planCode)
      .single();
    
    if (planError || !plan) {
      console.error('❌ Erro ao buscar plano:', planError);
      return;
    }
    
    console.log(`📦 Plano encontrado: ${plan.name} (ID: ${plan.id})`);
    
    // Verificar se já existe uma assinatura para este usuário
    const { data: existingSubscription, error: checkError } = await supabase
      .from('subscriptions')
      .select('id, plan_id, status')
      .eq('user_id', clientReferenceId)
      .single();
    
    if (existingSubscription) {
      console.log(`🔄 Assinatura existente encontrada (ID: ${existingSubscription.id})`);
      console.log(`- Plano atual: ${existingSubscription.plan_id}`);
      console.log(`- Status atual: ${existingSubscription.status}`);
      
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
        console.error('❌ Erro ao atualizar assinatura:', updateError);
        return;
      }
      
      console.log('✅ Assinatura atualizada com sucesso!');
    } else {
      console.log('➕ Criando nova assinatura...');
      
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
        console.error('❌ Erro ao criar assinatura:', insertError);
        return;
      }
      
      console.log('✅ Nova assinatura criada com sucesso!');
    }
    
    // Verificar se a função create_plan_limits_for_user existe
    console.log('🔧 Tentando criar limites do plano...');
    const { error: limitsError } = await supabase.rpc('create_plan_limits_for_user', {
      p_user_id: clientReferenceId,
      p_plan_id: plan.id
    });
    
    if (limitsError) {
      console.error('⚠️ Erro ao criar limites do plano (pode ser normal se a função não existir):', limitsError.message);
    } else {
      console.log('✅ Limites do plano criados com sucesso!');
    }
    
    console.log(`🎉 Checkout processado com sucesso para usuário: ${clientReferenceId}`);
    
    // Verificar o resultado final
    const { data: finalSubscription, error: finalError } = await supabase
      .from('subscriptions')
      .select(`
        *,
        plans:plan_id(code, name)
      `)
      .eq('user_id', clientReferenceId)
      .single();
    
    if (!finalError && finalSubscription) {
      console.log('\n📊 Estado final da assinatura:');
      console.log(`- Plano: ${finalSubscription.plans.code} (${finalSubscription.plans.name})`);
      console.log(`- Status: ${finalSubscription.status}`);
      console.log(`- Stripe Customer ID: ${finalSubscription.stripe_customer_id}`);
      console.log(`- Stripe Subscription ID: ${finalSubscription.stripe_subscription_id}`);
    }
    
  } catch (error) {
    console.error('❌ Erro ao processar checkout:', error);
  }
}

async function testCorrectedWebhook() {
  console.log('🧪 Testando função corrigida com dados reais do webhook...');
  console.log('=' .repeat(80));
  
  // Dados do evento checkout.session.completed que você forneceu
  const sessionData = {
    id: "cs_test_a18pHPBTxXvBuBXoMmyHiOSVx9NUVf8XLzGeNN6tQPy0ckt7EkQmJJx0jm",
    customer: "cus_SdGG8LZtpZQFuE",
    subscription: "sub_1RhzjmE6J8OSZPHgpziwQtiK",
    client_reference_id: "aa3f6c17-202f-481a-b040-feeae9118d33",
    status: "complete",
    payment_status: "paid",
    mode: "subscription",
    invoice: "in_1RhzjmE6J8OSZPHgd9XJiWEY"
  };
  
  await handleCheckoutCompleted(sessionData);
}

testCorrectedWebhook();