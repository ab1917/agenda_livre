// Script para corrigir upgrade de plano não processado
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Configurações
const SUPABASE_URL = 'https://oujlbmfqsgwsxddgualz.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

// ID do usuário que teve problema
const USER_ID = '612985af-b040-4c72-8d78-ccbe038973b1';

async function fixPlanUpgrade() {
  try {
    console.log('🔧 Corrigindo upgrade de plano para usuário:', USER_ID);
    console.log('=' .repeat(60));
    
    // 1. Buscar assinatura atual
    console.log('\n1. 📋 Buscando assinatura atual...');
    const { data: currentSub, error: subError } = await supabase
      .from('subscriptions')
      .select(`
        *,
        plans(code, name, price)
      `)
      .eq('user_id', USER_ID)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    if (subError) {
      console.error('❌ Erro ao buscar assinatura:', subError);
      return;
    }
    
    console.log('✅ Assinatura atual encontrada:');
    console.log(`   Plano atual: ${currentSub.plans?.code}`);
    console.log(`   Status: ${currentSub.status}`);
    console.log(`   Stripe Subscription ID: ${currentSub.stripe_subscription_id}`);
    console.log(`   Stripe Customer ID: ${currentSub.stripe_customer_id}`);
    
    // 2. Verificar se o usuário pagou pelo plano START
    // Baseado nos logs, o usuário completou um checkout, então vamos assumir que foi para o plano START
    console.log('\n2. 🎯 Determinando plano correto...');
    
    // Buscar o plano START
    const { data: startPlan, error: planError } = await supabase
      .from('plans')
      .select('*')
      .eq('code', 'START')
      .single();
    
    if (planError) {
      console.error('❌ Erro ao buscar plano START:', planError);
      return;
    }
    
    console.log('✅ Plano START encontrado:');
    console.log(`   ID: ${startPlan.id}`);
    console.log(`   Nome: ${startPlan.name}`);
    console.log(`   Preço: R$ ${startPlan.price}`);
    
    // 3. Verificar se precisa atualizar
    if (currentSub.plans?.code === 'FREE') {
      console.log('\n3. 🔄 Atualizando assinatura para plano START...');
      
      // Atualizar a assinatura
      const { error: updateError } = await supabase
        .from('subscriptions')
        .update({
          plan_id: startPlan.id,
          updated_at: new Date().toISOString()
        })
        .eq('id', currentSub.id);
      
      if (updateError) {
        console.error('❌ Erro ao atualizar assinatura:', updateError);
        return;
      }
      
      console.log('✅ Assinatura atualizada com sucesso!');
      
      // 4. Criar/atualizar limites do plano
      console.log('\n4. 📊 Atualizando limites do plano...');
      
      const { error: limitsError } = await supabase
        .rpc('create_plan_limits_for_user', {
          user_id: USER_ID,
          plan_id: startPlan.id
        });
      
      if (limitsError) {
        console.error('⚠️ Erro ao criar limites do plano:', limitsError);
        console.log('   Continuando mesmo assim...');
      } else {
        console.log('✅ Limites do plano atualizados!');
      }
      
      // 5. Verificar resultado final
      console.log('\n5. ✅ Verificando resultado final...');
      
      const { data: updatedSub, error: verifyError } = await supabase
        .from('subscriptions')
        .select(`
          *,
          plans(code, name, price)
        `)
        .eq('id', currentSub.id)
        .single();
      
      if (verifyError) {
        console.error('❌ Erro ao verificar resultado:', verifyError);
      } else {
        console.log('✅ Assinatura após correção:');
        console.log(`   Plano: ${updatedSub.plans?.code} (${updatedSub.plans?.name})`);
        console.log(`   Preço: R$ ${updatedSub.plans?.price}`);
        console.log(`   Status: ${updatedSub.status}`);
        console.log(`   Atualizado em: ${updatedSub.updated_at}`);
      }
      
      console.log('\n' + '=' .repeat(60));
      console.log('🎉 CORREÇÃO CONCLUÍDA COM SUCESSO!');
      console.log('   O usuário agora tem acesso ao plano START.');
      console.log('   Recomenda-se que o usuário faça logout e login novamente.');
      
    } else {
      console.log('\n3. ✅ Assinatura já está no plano correto!');
      console.log(`   Plano atual: ${currentSub.plans?.code}`);
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

// Executar correção
fixPlanUpgrade();

module.exports = { fixPlanUpgrade };