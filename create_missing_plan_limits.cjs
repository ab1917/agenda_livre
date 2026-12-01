const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Usar service role key para acesso completo
const supabase = createClient(
  process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL,
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
);

const TARGET_USER_ID = '652ae3c8-7343-460b-9b3f-a5f6932942c7';

async function createMissingPlanLimits() {
  console.log('🔧 Criando plan_limits ausente para o usuário...\n');
  console.log(`👤 Usuário: ${TARGET_USER_ID}`);
  
  try {
    // 1. Buscar dados da subscription atualizada
    const { data: subscription, error: subError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', TARGET_USER_ID)
      .single();
    
    if (subError) {
      console.error('❌ Erro ao buscar subscription:', subError);
      return;
    }
    
    console.log('\n📋 Dados da subscription:');
    console.log(`   Plan ID: ${subscription.plan_id}`);
    console.log(`   Period Start: ${subscription.current_period_start}`);
    console.log(`   Period End: ${subscription.current_period_end}`);
    
    // 2. Buscar dados do plano para obter limites
    const { data: plan, error: planError } = await supabase
      .from('plans')
      .select('*')
      .eq('id', subscription.plan_id)
      .single();
    
    if (planError) {
      console.error('❌ Erro ao buscar plano:', planError);
      return;
    }
    
    console.log('\n📊 Dados do plano:');
    console.log(`   Nome: ${plan.name}`);
    console.log(`   Código: ${plan.code}`);
    console.log(`   Preço: R$ ${plan.price_monthly}`);
    console.log(`   Agendamentos: ${plan.appointments_limit}`);
    console.log(`   WhatsApp: ${plan.whatsapp_limit}`);
    
    // 3. Criar plan_limits baseado nos dados da subscription e plano
    const planLimitsData = {
      user_id: TARGET_USER_ID,
      plan_id: subscription.plan_id,
      appointments_limit: plan.appointments_limit || 400,
      appointments_used: 0,
      whatsapp_messages_limit: plan.whatsapp_limit || 500,
      whatsapp_messages_used: 0,
      current_period_start: subscription.current_period_start,
      current_period_end: subscription.current_period_end,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    console.log('\n🔧 Criando plan_limits...');
    console.log('Dados a serem inseridos:', planLimitsData);
    
    const { data: newPlanLimits, error: insertError } = await supabase
      .from('plan_limits')
      .insert(planLimitsData)
      .select()
      .single();
    
    if (insertError) {
      console.error('❌ Erro ao criar plan_limits:', insertError);
      return;
    }
    
    console.log('✅ Plan_limits criado com sucesso!');
    console.log('ID:', newPlanLimits.id);
    
    // 4. Verificar se a função RPC funciona agora
    console.log('\n🧪 Testando função RPC get_user_plan_limits...');
    
    const { data: rpcResult, error: rpcError } = await supabase
      .rpc('get_user_plan_limits', { p_user_id: TARGET_USER_ID });
    
    if (rpcError) {
      console.error('❌ Erro na função RPC:', rpcError);
    } else {
      console.log('✅ Função RPC funcionando!');
      console.log('Resultado:', rpcResult);
    }
    
    // 5. Aplicar a mesma correção para outros usuários sem plan_limits
    console.log('\n🔍 Verificando outros usuários sem plan_limits...');
    
    // Buscar usuários com subscription mas sem plan_limits
    const { data: subscriptionsWithoutLimits, error: searchError } = await supabase
      .from('subscriptions')
      .select(`
        user_id,
        plan_id,
        current_period_start,
        current_period_end,
        plans!inner(name, code, appointments_limit, whatsapp_limit)
      `)
      .not('user_id', 'in', `(SELECT user_id FROM plan_limits)`)
      .limit(5);
    
    if (searchError) {
      console.error('❌ Erro ao buscar usuários sem plan_limits:', searchError);
    } else {
      console.log(`\n👥 Encontrados ${subscriptionsWithoutLimits?.length || 0} usuários sem plan_limits`);
      
      for (const sub of subscriptionsWithoutLimits || []) {
        console.log(`\n👤 Usuário: ${sub.user_id.substring(0, 8)}...`);
        console.log(`   Plano: ${sub.plans.name}`);
        
        const userPlanLimitsData = {
          user_id: sub.user_id,
          plan_id: sub.plan_id,
          appointments_limit: sub.plans.appointments_limit || 400,
          appointments_used: 0,
          whatsapp_messages_limit: sub.plans.whatsapp_limit || 500,
          whatsapp_messages_used: 0,
          current_period_start: sub.current_period_start,
          current_period_end: sub.current_period_end,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        
        const { error: userInsertError } = await supabase
          .from('plan_limits')
          .insert(userPlanLimitsData);
        
        if (userInsertError) {
          console.log(`   ❌ Erro: ${userInsertError.message}`);
        } else {
          console.log('   ✅ Plan_limits criado');
        }
      }
    }
    
    console.log('\n🎉 Processo concluído!');
    console.log('🔄 Agora recarregue a aplicação para ver os cards funcionando corretamente.');
    
  } catch (error) {
    console.error('❌ Erro durante criação:', error);
  }
}

// Executar a função
createMissingPlanLimits();