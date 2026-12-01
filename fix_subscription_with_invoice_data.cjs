// Script para corrigir assinatura usando dados da fatura
const { createClient } = require('@supabase/supabase-js');
const Stripe = require('stripe');
require('dotenv').config();

// Configurações
const SUPABASE_URL = 'https://oujlbmfqsgwsxddgualz.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
const stripe = new Stripe(STRIPE_SECRET_KEY);

// Dados encontrados
const USER_ID = '612985af-b040-4c72-8d78-ccbe038973b1';
const CUSTOMER_ID = 'cus_SasLrK1MF9R3pL'; // Customer mais antigo
const SUBSCRIPTION_ID = 'sub_1RfgarE6J8OSZPHgYo2BvuQi'; // Assinatura mais antiga
const PRICE_ID = 'price_1RfWk0E6J8OSZPHgal89rE2W'; // PRO plan

async function fixSubscriptionWithInvoiceData() {
  try {
    console.log('🔧 Corrigindo assinatura com dados da fatura...');
    console.log('=' .repeat(60));
    
    // 1. Buscar dados completos da assinatura
    console.log('\n1. 📋 Buscando dados da assinatura...');
    
    const subscription = await stripe.subscriptions.retrieve(SUBSCRIPTION_ID, {
      expand: ['latest_invoice']
    });
    
    console.log('✅ Assinatura encontrada:');
    console.log(`   ID: ${subscription.id}`);
    console.log(`   Status: ${subscription.status}`);
    console.log(`   Start date: ${subscription.start_date}`);
    console.log(`   Price ID: ${subscription.items.data[0]?.price.id}`);
    
    // 2. Calcular período baseado na fatura e start_date
    let periodStart, periodEnd;
    
    if (subscription.latest_invoice) {
      console.log('\n2. 🧾 Usando dados da última fatura...');
      const invoice = subscription.latest_invoice;
      
      console.log(`   Fatura ID: ${invoice.id}`);
      console.log(`   Status: ${invoice.status}`);
      console.log(`   Period start: ${invoice.period_start}`);
      console.log(`   Period end: ${invoice.period_end}`);
      
      // Se a fatura tem período válido, usar esses dados
      if (invoice.period_start && invoice.period_end && invoice.period_start !== invoice.period_end) {
        periodStart = new Date(invoice.period_start * 1000);
        periodEnd = new Date(invoice.period_end * 1000);
      } else {
        // Senão, calcular baseado no start_date + 1 mês
        periodStart = new Date(subscription.start_date * 1000);
        periodEnd = new Date(periodStart);
        periodEnd.setMonth(periodEnd.getMonth() + 1);
      }
    } else {
      console.log('\n2. 📅 Calculando período baseado no start_date...');
      periodStart = new Date(subscription.start_date * 1000);
      periodEnd = new Date(periodStart);
      periodEnd.setMonth(periodEnd.getMonth() + 1);
    }
    
    console.log(`\n✅ Período calculado:`);
    console.log(`   Início: ${periodStart.toISOString()}`);
    console.log(`   Fim: ${periodEnd.toISOString()}`);
    
    // 3. Mapear price_id para plan_code
    console.log('\n3. 🗺️ Mapeando plano...');
    
    let planCode = 'FREE';
    switch (PRICE_ID) {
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
    
    console.log(`✅ Plano mapeado: ${planCode}`);
    
    // 4. Buscar o plano no banco
    console.log('\n4. 🔍 Buscando plano no banco...');
    
    const { data: planData, error: planError } = await supabase
      .from('plans')
      .select('*')
      .eq('code', planCode)
      .single();
    
    if (planError || !planData) {
      console.error('❌ Erro ao buscar plano:', planError?.message);
      return;
    }
    
    console.log(`✅ Plano encontrado: ${planData.name} (${planData.code})`);
    
    // 5. Atualizar assinatura no banco
    console.log('\n5. 💾 Atualizando assinatura no banco...');
    
    const { error: updateError } = await supabase
      .from('subscriptions')
      .update({
        plan_id: planData.id,
        stripe_subscription_id: subscription.id,
        stripe_customer_id: CUSTOMER_ID,
        status: subscription.status,
        current_period_start: periodStart.toISOString(),
        current_period_end: periodEnd.toISOString(),
        cancel_at_period_end: subscription.cancel_at_period_end || false,
        canceled_at: subscription.canceled_at ? new Date(subscription.canceled_at * 1000).toISOString() : null,
        updated_at: new Date().toISOString()
      })
      .eq('user_id', USER_ID);
    
    if (updateError) {
      console.error('❌ Erro ao atualizar assinatura:', updateError.message);
      return;
    }
    
    console.log('✅ Assinatura atualizada com sucesso!');
    
    // 6. Atualizar limites do plano
    console.log('\n6. 🎯 Atualizando limites do plano...');
    
    const { error: limitsError } = await supabase.rpc('create_plan_limits_for_user', {
      p_user_id: USER_ID,
      p_plan_id: planData.id
    });
    
    if (limitsError) {
      console.error('❌ Erro ao atualizar limites:', limitsError.message);
    } else {
      console.log('✅ Limites do plano atualizados!');
    }
    
    // 7. Verificar resultado final
    console.log('\n7. ✅ Verificando resultado final...');
    
    const { data: finalSubscription, error: finalError } = await supabase
      .from('subscriptions')
      .select(`
        *,
        plans!inner(name, code, price)
      `)
      .eq('user_id', USER_ID)
      .single();
    
    if (finalError) {
      console.error('❌ Erro ao verificar resultado:', finalError.message);
    } else {
      console.log('\n🎉 Correção concluída com sucesso!');
      console.log('=' .repeat(60));
      console.log(`👤 Usuário: ${USER_ID}`);
      console.log(`🏢 Customer ID: ${finalSubscription.stripe_customer_id}`);
      console.log(`📋 Subscription ID: ${finalSubscription.stripe_subscription_id}`);
      console.log(`📦 Plano: ${finalSubscription.plans.name} (${finalSubscription.plans.code})`);
      console.log(`💰 Preço: R$ ${finalSubscription.plans.price}`);
      console.log(`📅 Status: ${finalSubscription.status}`);
      console.log(`📅 Período: ${finalSubscription.current_period_start} até ${finalSubscription.current_period_end}`);
      console.log('=' .repeat(60));
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

// Executar correção
fixSubscriptionWithInvoiceData();

module.exports = { fixSubscriptionWithInvoiceData };