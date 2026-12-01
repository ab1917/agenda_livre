const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function fixUserPlan() {
  try {
    const userId = '612985af-b040-4c72-8d78-ccbe038973b1';
    console.log('🔧 Corrigindo plano do usuário:', userId);
    
    // 1. Buscar plan_limits atual (mais recente)
    const { data: currentPlanLimits } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    console.log('\n📊 Plan Limit atual:');
    console.log(`   ID: ${currentPlanLimits.id}`);
    console.log(`   Plan ID: ${currentPlanLimits.plan_id}`);
    console.log(`   Limites: ${currentPlanLimits.appointments_limit} agendamentos, ${currentPlanLimits.whatsapp_messages_limit} WhatsApp`);
    
    // 2. Buscar detalhes do plano Pro
    const { data: proPlan } = await supabase
      .from('plans')
      .select('*')
      .eq('name', 'Pro')
      .single();
    
    console.log('\n📋 Plano Pro:');
    console.log(`   ID: ${proPlan.id}`);
    console.log(`   Nome: ${proPlan.name}`);
    console.log(`   Preço: R$ ${proPlan.price}`);
    console.log(`   Limites: ${proPlan.appointments_limit} agendamentos, ${proPlan.whatsapp_messages_limit} WhatsApp`);
    
    // 3. Verificar se precisa atualizar
    if (currentPlanLimits.plan_id === proPlan.id) {
      console.log('\n✅ Usuário já está no plano Pro. Nenhuma correção necessária.');
      return;
    }
    
    console.log('\n🔄 Atualizando plan_limits para plano Pro...');
    
    // 4. Atualizar o plan_limit mais recente
    const { error: updateError } = await supabase
      .from('plan_limits')
      .update({
        plan_id: proPlan.id,
        appointments_limit: proPlan.appointments_limit,
        appointments_used: currentPlanLimits.appointments_used, // Manter o uso atual
        clients_limit: proPlan.clients_limit,
        services_limit: proPlan.services_limit,
        whatsapp_messages_limit: proPlan.whatsapp_messages_limit,
        whatsapp_messages_used: currentPlanLimits.whatsapp_messages_used, // Manter o uso atual
        updated_at: new Date().toISOString()
      })
      .eq('id', currentPlanLimits.id);
    
    if (updateError) {
      console.error('❌ Erro ao atualizar plan_limits:', updateError);
      return;
    }
    
    console.log('✅ Plan_limits atualizado com sucesso!');
    
    // 5. Verificar resultado
    const { data: updatedPlanLimits } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('id', currentPlanLimits.id)
      .single();
    
    console.log('\n📊 Plan Limit após atualização:');
    console.log(`   ID: ${updatedPlanLimits.id}`);
    console.log(`   Plan ID: ${updatedPlanLimits.plan_id}`);
    console.log(`   Limites: ${updatedPlanLimits.appointments_limit} agendamentos, ${updatedPlanLimits.whatsapp_messages_limit} WhatsApp`);
    console.log(`   Uso: ${updatedPlanLimits.appointments_used} agendamentos, ${updatedPlanLimits.whatsapp_messages_used} WhatsApp`);
    console.log(`   Atualizado: ${updatedPlanLimits.updated_at}`);
    
    // 6. Verificar se os limites estão corretos
    const limitsCorrect = (
      updatedPlanLimits.plan_id === proPlan.id &&
      updatedPlanLimits.appointments_limit === proPlan.appointments_limit &&
      updatedPlanLimits.whatsapp_messages_limit === proPlan.whatsapp_messages_limit
    );
    
    if (limitsCorrect) {
      console.log('\n🎉 SUCESSO: Usuário agora tem os limites corretos do plano Pro!');
      console.log(`   ✅ ${proPlan.appointments_limit} agendamentos por mês`);
      console.log(`   ✅ ${proPlan.whatsapp_messages_limit} mensagens WhatsApp por mês`);
      console.log(`   ✅ ${proPlan.clients_limit} clientes`);
      console.log(`   ✅ ${proPlan.services_limit} serviços`);
    } else {
      console.log('\n❌ ERRO: Limites ainda não estão corretos após a atualização.');
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

fixUserPlan();