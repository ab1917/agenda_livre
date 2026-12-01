// Script para simular evento de checkout.session.completed
const { createClient } = require('@supabase/supabase-js');
const Stripe = require('stripe');
require('dotenv').config();

// Configurações
const SUPABASE_URL = 'https://oujlbmfqsgwsxddgualz.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
const stripe = new Stripe(STRIPE_SECRET_KEY);

// ID do usuário que teve problema
const USER_ID = '612985af-b040-4c72-8d78-ccbe038973b1';

async function simulateCheckoutEvent() {
  try {
    console.log('🔄 Simulando evento de checkout.session.completed...');
    console.log('=' .repeat(60));
    
    // 1. Buscar dados atuais do usuário
    console.log('\n1. 📊 Buscando dados atuais do usuário...');
    
    const { data: currentSub, error: subError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', USER_ID)
      .single();
    
    if (subError) {
      console.error('❌ Erro ao buscar assinatura atual:', subError.message);
      return;
    }
    
    console.log('✅ Assinatura atual encontrada:');
    console.log(`   User ID: ${currentSub.user_id}`);
    console.log(`   Plan ID: ${currentSub.plan_id}`);
    console.log(`   Stripe Customer ID: ${currentSub.stripe_customer_id}`);
    console.log(`   Stripe Subscription ID: ${currentSub.stripe_subscription_id}`);
    console.log(`   Status: ${currentSub.status}`);
    
    // 2. Buscar plano atual
    const { data: currentPlan, error: planError } = await supabase
      .from('plans')
      .select('*')
      .eq('id', currentSub.plan_id)
      .single();
    
    if (!planError && currentPlan) {
      console.log(`   Plano atual: ${currentPlan.name} (${currentPlan.code})`);
    }
    
    // 3. Verificar se há uma assinatura ativa no Stripe
    if (currentSub.stripe_subscription_id) {
      console.log('\n2. 🔍 Verificando assinatura no Stripe...');
      
      try {
        const stripeSubscription = await stripe.subscriptions.retrieve(currentSub.stripe_subscription_id);
        console.log('✅ Assinatura encontrada no Stripe:');
        console.log(`   ID: ${stripeSubscription.id}`);
        console.log(`   Status: ${stripeSubscription.status}`);
        console.log(`   Customer: ${stripeSubscription.customer}`);
        console.log(`   Price ID: ${stripeSubscription.items.data[0]?.price.id}`);
        
        const priceId = stripeSubscription.items.data[0]?.price.id;
        
        // 4. Mapear price_id para plan_code
        console.log('\n3. 🗺️ Mapeando Price ID para Plano...');
        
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
        
        console.log(`   Price ID: ${priceId}`);
        console.log(`   Plano mapeado: ${planCode}`);
        console.log(`   STRIPE_START_PRICE_ID: ${process.env.STRIPE_START_PRICE_ID}`);
        console.log(`   STRIPE_PRO_PRICE_ID: ${process.env.STRIPE_PRO_PRICE_ID}`);
        console.log(`   STRIPE_SUPER_PLUS_PRICE_ID: ${process.env.STRIPE_SUPER_PLUS_PRICE_ID}`);
        
        // 5. Buscar o plano correto no banco
        const { data: targetPlan, error: targetPlanError } = await supabase
          .from('plans')
          .select('*')
          .eq('code', planCode)
          .single();
        
        if (targetPlanError || !targetPlan) {
          console.error('❌ Erro ao buscar plano alvo:', targetPlanError?.message);
          return;
        }
        
        console.log(`\n4. 🎯 Plano alvo encontrado: ${targetPlan.name} (${targetPlan.code})`);
        
        // 6. Verificar se precisa atualizar
        if (currentSub.plan_id === targetPlan.id) {
          console.log('\n✅ O usuário já está no plano correto!');
          console.log('   Não é necessário fazer alterações.');
        } else {
          console.log('\n🔄 Atualizando plano do usuário...');
          
          // Atualizar assinatura
          const { error: updateError } = await supabase
            .from('subscriptions')
            .update({
              plan_id: targetPlan.id,
              status: stripeSubscription.status,
              current_period_start: new Date(stripeSubscription.current_period_start * 1000).toISOString(),
              current_period_end: new Date(stripeSubscription.current_period_end * 1000).toISOString(),
              cancel_at_period_end: stripeSubscription.cancel_at_period_end,
              canceled_at: stripeSubscription.canceled_at ? new Date(stripeSubscription.canceled_at * 1000).toISOString() : null,
              updated_at: new Date().toISOString()
            })
            .eq('user_id', USER_ID);
          
          if (updateError) {
            console.error('❌ Erro ao atualizar assinatura:', updateError.message);
            return;
          }
          
          console.log('✅ Assinatura atualizada com sucesso!');
          
          // Criar/atualizar limites do plano
          console.log('\n5. 📏 Atualizando limites do plano...');
          
          const { error: limitsError } = await supabase.rpc('create_plan_limits_for_user', {
            p_user_id: USER_ID,
            p_plan_id: targetPlan.id
          });
          
          if (limitsError) {
            console.error('❌ Erro ao atualizar limites:', limitsError.message);
          } else {
            console.log('✅ Limites do plano atualizados com sucesso!');
          }
          
          console.log(`\n🎉 Mudança de plano processada com sucesso!`);
          console.log(`   Usuário: ${USER_ID}`);
          console.log(`   Plano anterior: ${currentPlan?.name || 'Desconhecido'}`);
          console.log(`   Plano atual: ${targetPlan.name}`);
        }
        
      } catch (stripeError) {
        console.error('❌ Erro ao buscar assinatura no Stripe:', stripeError.message);
      }
    } else {
      console.log('\n⚠️ Usuário não possui stripe_subscription_id');
    }
    
    // 7. Verificar estado final
    console.log('\n6. 🔍 Verificando estado final...');
    
    const { data: finalSub, error: finalError } = await supabase
      .from('subscriptions')
      .select(`
        *,
        plans!inner(name, code, price)
      `)
      .eq('user_id', USER_ID)
      .single();
    
    if (!finalError && finalSub) {
      console.log('✅ Estado final da assinatura:');
      console.log(`   Plano: ${finalSub.plans.name} (${finalSub.plans.code})`);
      console.log(`   Preço: R$ ${finalSub.plans.price}`);
      console.log(`   Status: ${finalSub.status}`);
      console.log(`   Período: ${finalSub.current_period_start} até ${finalSub.current_period_end}`);
    }
    
    console.log('\n' + '=' .repeat(60));
    console.log('🔄 Simulação concluída!');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

// Executar simulação
simulateCheckoutEvent();

module.exports = { simulateCheckoutEvent };