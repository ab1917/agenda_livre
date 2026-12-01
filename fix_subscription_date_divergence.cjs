#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Variáveis de ambiente VITE_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórias');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function fixSubscriptionDateDivergence() {
  console.log('🔧 Corrigindo divergência de datas na subscription...');
  
  try {
    const testUserId = '8d6f8d6a-2318-43d4-9836-e6fd21243484';
    
    // 1. Buscar dados corretos do plan_limits
    console.log('\n📋 1. Buscando dados corretos do plan_limits...');
    
    const { data: planLimits, error: planError } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', testUserId)
      .order('updated_at', { ascending: false })
      .limit(1)
      .single();
    
    if (planError) {
      console.log('❌ Erro ao buscar plan_limits:', planError.message);
      return;
    }
    
    console.log('✅ plan_limits encontrado:');
    console.log('   - Início correto:', planLimits.current_period_start);
    console.log('   - Fim correto:', planLimits.current_period_end);
    
    // 2. Buscar subscription atual
    console.log('\n📋 2. Buscando subscription atual...');
    
    const { data: subscription, error: subError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', testUserId)
      .single();
    
    if (subError) {
      console.log('❌ Erro ao buscar subscription:', subError.message);
      return;
    }
    
    console.log('✅ subscription encontrada:');
    console.log('   - Início incorreto:', subscription.current_period_start);
    console.log('   - Fim incorreto:', subscription.current_period_end);
    
    // 3. Corrigir dados da subscription
    console.log('\n🔧 3. Corrigindo dados da subscription...');
    
    const { data: updatedSub, error: updateError } = await supabase
      .from('subscriptions')
      .update({
        current_period_start: planLimits.current_period_start,
        current_period_end: planLimits.current_period_end,
        updated_at: new Date().toISOString()
      })
      .eq('user_id', testUserId)
      .select()
      .single();
    
    if (updateError) {
      console.log('❌ Erro ao atualizar subscription:', updateError.message);
      return;
    }
    
    console.log('✅ subscription atualizada com sucesso!');
    console.log('   - Novo início:', updatedSub.current_period_start);
    console.log('   - Novo fim:', updatedSub.current_period_end);
    
    // 4. Verificar se há outros usuários com o mesmo problema
    console.log('\n🔍 4. Verificando outros usuários com problema similar...');
    
    const { data: problematicSubs, error: checkError } = await supabase
      .from('subscriptions')
      .select('user_id, current_period_end')
      .gt('current_period_end', '2030-01-01T00:00:00.000Z') // Datas muito no futuro
      .limit(10);
    
    if (checkError) {
      console.log('⚠️ Erro ao verificar outras subscriptions:', checkError.message);
    } else {
      console.log(`✅ Encontradas ${problematicSubs?.length || 0} subscriptions com datas problemáticas`);
      
      if (problematicSubs && problematicSubs.length > 0) {
        console.log('   Usuários afetados:');
        for (const sub of problematicSubs) {
          console.log(`   - ${sub.user_id}: ${sub.current_period_end}`);
        }
        
        console.log('\n💡 Recomendação: Execute correção em massa para todos os usuários');
      }
    }
    
    // 5. Testar função unificada após correção
    console.log('\n🧪 5. Testando função unificada após correção...');
    
    const { data: unifiedData, error: unifiedError } = await supabase.rpc('get_unified_dashboard_metrics', { 
      p_user_id: testUserId 
    });
    
    if (unifiedError) {
      console.log('❌ Erro na função unificada:', unifiedError.message);
    } else {
      console.log('✅ Função unificada funcionando após correção:');
      
      if (unifiedData?.billing_cycle) {
        console.log('   - Início:', unifiedData.billing_cycle.start);
        console.log('   - Fim:', unifiedData.billing_cycle.end);
        console.log('   - Dias restantes:', unifiedData.billing_cycle.days_remaining);
        console.log('   - Progresso:', unifiedData.billing_cycle.progress_percentage + '%');
      }
    }
    
    // 6. Verificar consistência final
    console.log('\n✅ 6. Verificação final de consistência...');
    
    // Buscar dados atualizados
    const { data: finalPlanLimits } = await supabase
      .from('plan_limits')
      .select('current_period_end')
      .eq('user_id', testUserId)
      .single();
    
    const { data: finalSubscription } = await supabase
      .from('subscriptions')
      .select('current_period_end')
      .eq('user_id', testUserId)
      .single();
    
    if (finalPlanLimits && finalSubscription) {
      const planDate = new Date(finalPlanLimits.current_period_end);
      const subDate = new Date(finalSubscription.current_period_end);
      const timeDiff = Math.abs(planDate - subDate);
      
      if (timeDiff < 1000) { // Menos de 1 segundo de diferença
        console.log('🎉 SUCESSO! Datas agora estão consistentes');
        console.log('   plan_limits:', finalPlanLimits.current_period_end);
        console.log('   subscription:', finalSubscription.current_period_end);
      } else {
        console.log('⚠️ Ainda há pequena divergência:');
        console.log('   plan_limits:', finalPlanLimits.current_period_end);
        console.log('   subscription:', finalSubscription.current_period_end);
      }
    }
    
    console.log('\n🎯 Resultado esperado nos cards:');
    console.log('✅ Card "Sua Assinatura": Deve mostrar data correta agora');
    console.log('✅ Card "Resumo do Plano": Deve manter consistência');
    console.log('✅ Todos os cards: Devem mostrar mesmos dias restantes');
    
    console.log('\n📋 Próximos passos:');
    console.log('1. Testar dashboard na aplicação (npm run dev)');
    console.log('2. Verificar se cards mostram datas consistentes');
    console.log('3. Migrar card "Sua Assinatura" para usar função unificada');
    console.log('4. Monitorar para garantir que problema não retorne');
    
    console.log('\n✨ Correção concluída!');
    
  } catch (error) {
    console.error('❌ Erro na correção:', error);
  }
}

fixSubscriptionDateDivergence();