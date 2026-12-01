const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function fixAlannaPlan() {
  try {
    console.log('🔧 Corrigindo plano da Alanna Sampaio...');
    console.log('=' .repeat(60));
    
    const alannaUserId = '28d68ffa-8c29-4387-ac25-5ce9d736e3ee';
    
    // 1. Verificar status atual
    console.log('1. Verificando status atual...');
    const { data: currentSub, error: currentError } = await supabase
      .from('subscriptions')
      .select(`
        *,
        plans(code, name, price)
      `)
      .eq('user_id', alannaUserId)
      .single();
    
    if (currentError) {
      console.error('❌ Erro ao buscar assinatura atual:', currentError);
      return;
    }
    
    console.log('📊 Status atual:');
    console.log(`   Plano: ${currentSub.plans?.code} (${currentSub.plans?.name})`);
    console.log(`   Status: ${currentSub.status}`);
    console.log(`   Preço: R$ ${currentSub.plans?.price || 0}`);
    
    // 2. Buscar plano START
    console.log('\n2. Buscando plano START...');
    const { data: startPlan, error: planError } = await supabase
      .from('plans')
      .select('*')
      .eq('code', 'START')
      .single();
    
    if (planError) {
      console.error('❌ Erro ao buscar plano START:', planError);
      return;
    }
    
    console.log('📋 Plano START encontrado:');
    console.log(`   ID: ${startPlan.id}`);
    console.log(`   Nome: ${startPlan.name}`);
    console.log(`   Preço: R$ ${startPlan.price}`);
    
    // 3. Confirmar se deve atualizar
    if (currentSub.plans?.code === 'START') {
      console.log('✅ Alanna já está no plano START!');
      
      // Verificar limites
      const { data: limits, error: limitsError } = await supabase
        .from('plan_limits')
        .select('*')
        .eq('user_id', alannaUserId);
      
      if (limitsError) {
        console.error('❌ Erro ao verificar limites:', limitsError);
      } else {
        console.log(`📊 Limites encontrados: ${limits?.length || 0}`);
        if (!limits || limits.length === 0) {
          console.log('⚠️ Limites não encontrados, criando...');
          await createPlanLimits(alannaUserId, startPlan.id);
        } else {
          console.log('✅ Limites já existem');
        }
      }
      return;
    }
    
    // 4. Atualizar assinatura
    console.log('\n3. Atualizando assinatura para plano START...');
    const { error: updateError } = await supabase
      .from('subscriptions')
      .update({
        plan_id: startPlan.id,
        status: 'active',
        updated_at: new Date().toISOString()
      })
      .eq('user_id', alannaUserId);
    
    if (updateError) {
      console.error('❌ Erro ao atualizar assinatura:', updateError);
      return;
    }
    
    console.log('✅ Assinatura atualizada com sucesso!');
    
    // 5. Criar limites do plano
    console.log('\n4. Criando limites do plano START...');
    await createPlanLimits(alannaUserId, startPlan.id);
    
    // 6. Verificar resultado final
    console.log('\n5. Verificando resultado final...');
    const { data: finalSub, error: finalError } = await supabase
      .from('subscriptions')
      .select(`
        *,
        plans(code, name, price)
      `)
      .eq('user_id', alannaUserId)
      .single();
    
    if (finalError) {
      console.error('❌ Erro ao verificar resultado:', finalError);
    } else {
      console.log('🎉 RESULTADO FINAL:');
      console.log(`   ✅ Plano: ${finalSub.plans?.code} (${finalSub.plans?.name})`);
      console.log(`   ✅ Status: ${finalSub.status}`);
      console.log(`   ✅ Preço: R$ ${finalSub.plans?.price}`);
      console.log(`   ✅ Atualizado em: ${new Date(finalSub.updated_at).toLocaleString('pt-BR')}`);
    }
    
    // 7. Verificar limites criados
    const { data: finalLimits, error: finalLimitsError } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', alannaUserId);
    
    if (finalLimitsError) {
      console.error('❌ Erro ao verificar limites finais:', finalLimitsError);
    } else {
      console.log(`   ✅ Limites criados: ${finalLimits?.length || 0} registros`);
    }
    
    console.log('\n🎯 CORREÇÃO CONCLUÍDA COM SUCESSO!');
    console.log('📞 Alanna Sampaio pode ser notificada que seu plano está ativo.');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

async function createPlanLimits(userId, planId) {
  try {
    const { error: limitsError } = await supabase.rpc('create_plan_limits_for_user', {
      p_user_id: userId,
      p_plan_id: planId
    });
    
    if (limitsError) {
      console.error('❌ Erro ao criar limites:', limitsError);
      
      // Tentar método alternativo se a função RPC falhar
      console.log('⚠️ Tentando método alternativo...');
      
      // Buscar configurações padrão do plano START
      const { data: planConfig, error: configError } = await supabase
        .from('plans')
        .select('*')
        .eq('id', planId)
        .single();
      
      if (configError) {
        console.error('❌ Erro ao buscar configuração do plano:', configError);
        return;
      }
      
      // Criar limites manualmente baseado no plano START
      const limits = [
        { limit_type: 'appointments_per_month', limit_value: 100 },
        { limit_type: 'clients_total', limit_value: 50 },
        { limit_type: 'services_total', limit_value: 10 },
        { limit_type: 'whatsapp_messages_per_month', limit_value: 500 }
      ];
      
      for (const limit of limits) {
        const { error: insertError } = await supabase
          .from('plan_limits')
          .insert({
            user_id: userId,
            plan_id: planId,
            limit_type: limit.limit_type,
            limit_value: limit.limit_value,
            current_usage: 0
          });
        
        if (insertError) {
          console.error(`❌ Erro ao inserir limite ${limit.limit_type}:`, insertError);
        } else {
          console.log(`✅ Limite ${limit.limit_type} criado: ${limit.limit_value}`);
        }
      }
    } else {
      console.log('✅ Limites criados via função RPC');
    }
  } catch (err) {
    console.error('❌ Erro ao criar limites:', err);
  }
}

fixAlannaPlan();