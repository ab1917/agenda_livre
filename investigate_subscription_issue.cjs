// Script para investigar problema de mudança de plano
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Configurações
const SUPABASE_URL = 'https://oujlbmfqsgwsxddgualz.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

// ID do usuário que teve problema
const USER_ID = '612985af-b040-4c72-8d78-ccbe038973b1';

async function investigateSubscriptionIssue() {
  try {
    console.log('🔍 Investigando problema de assinatura para usuário:', USER_ID);
    console.log('=' .repeat(60));
    
    // 1. Verificar dados do usuário
    console.log('\n1. 👤 Dados do usuário:');
    const { data: userData, error: userError } = await supabase.auth.admin.getUserById(USER_ID);
    
    if (userError) {
      console.error('❌ Erro ao buscar usuário:', userError);
    } else {
      console.log('✅ Usuário encontrado:', {
        id: userData.user.id,
        email: userData.user.email,
        stripe_customer_id: userData.user.raw_user_meta_data?.stripe_customer_id
      });
    }
    
    // 2. Verificar todas as assinaturas do usuário
    console.log('\n2. 📋 Todas as assinaturas do usuário:');
    const { data: allSubs, error: allSubsError } = await supabase
      .from('subscriptions')
      .select(`
        *,
        plans(code, name, price)
      `)
      .eq('user_id', USER_ID)
      .order('created_at', { ascending: false });
    
    if (allSubsError) {
      console.error('❌ Erro ao buscar assinaturas:', allSubsError);
    } else {
      console.log(`✅ Encontradas ${allSubs.length} assinaturas:`);
      allSubs.forEach((sub, index) => {
        console.log(`  ${index + 1}. ID: ${sub.id}`);
        console.log(`     Plano: ${sub.plans?.code} (${sub.plans?.name})`);
        console.log(`     Status: ${sub.status}`);
        console.log(`     Stripe Sub ID: ${sub.stripe_subscription_id}`);
        console.log(`     Stripe Customer ID: ${sub.stripe_customer_id}`);
        console.log(`     Criado em: ${sub.created_at}`);
        console.log(`     Atualizado em: ${sub.updated_at}`);
        console.log(`     Período atual: ${sub.current_period_start} até ${sub.current_period_end}`);
        console.log('     ---');
      });
    }
    
    // 3. Verificar eventos de webhook recentes
    console.log('\n3. 📡 Eventos de webhook recentes:');
    const { data: webhookEvents, error: webhookError } = await supabase
      .from('webhook_events')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10);
    
    if (webhookError) {
      console.error('❌ Erro ao buscar eventos de webhook:', webhookError);
    } else {
      console.log(`✅ Encontrados ${webhookEvents.length} eventos recentes:`);
      webhookEvents.forEach((event, index) => {
        console.log(`  ${index + 1}. Tipo: ${event.type}`);
        console.log(`     ID: ${event.id}`);
        console.log(`     Criado em: ${event.created_at}`);
        console.log(`     Processado: ${event.processed ? 'Sim' : 'Não'}`);
        if (event.data?.object?.customer) {
          console.log(`     Customer ID: ${event.data.object.customer}`);
        }
        if (event.data?.object?.subscription) {
          console.log(`     Subscription ID: ${event.data.object.subscription}`);
        }
        console.log('     ---');
      });
    }
    
    // 4. Verificar logs de pagamento
    console.log('\n4. 💳 Histórico de pagamentos:');
    const { data: paymentHistory, error: paymentError } = await supabase
      .from('payment_history')
      .select('*')
      .eq('user_id', USER_ID)
      .order('created_at', { ascending: false })
      .limit(5);
    
    if (paymentError) {
      console.error('❌ Erro ao buscar histórico de pagamentos:', paymentError);
    } else {
      console.log(`✅ Encontrados ${paymentHistory.length} pagamentos:`);
      paymentHistory.forEach((payment, index) => {
        console.log(`  ${index + 1}. Valor: R$ ${payment.amount}`);
        console.log(`     Status: ${payment.status}`);
        console.log(`     Stripe Payment Intent: ${payment.stripe_payment_intent_id}`);
        console.log(`     Criado em: ${payment.created_at}`);
        console.log('     ---');
      });
    }
    
    // 5. Verificar planos disponíveis
    console.log('\n5. 📊 Planos disponíveis:');
    const { data: plans, error: plansError } = await supabase
      .from('plans')
      .select('*')
      .order('price', { ascending: true });
    
    if (plansError) {
      console.error('❌ Erro ao buscar planos:', plansError);
    } else {
      console.log(`✅ Encontrados ${plans.length} planos:`);
      plans.forEach((plan, index) => {
        console.log(`  ${index + 1}. ${plan.code} - ${plan.name}`);
        console.log(`     Preço: R$ ${plan.price}`);
        console.log(`     Stripe Price ID: ${plan.stripe_price_id}`);
        console.log(`     Ativo: ${plan.active ? 'Sim' : 'Não'}`);
        console.log('     ---');
      });
    }
    
    console.log('\n' + '=' .repeat(60));
    console.log('🔍 Investigação concluída!');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

// Executar investigação
investigateSubscriptionIssue();

module.exports = { investigateSubscriptionIssue };