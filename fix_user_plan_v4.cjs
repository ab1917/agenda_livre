const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function fixUserPlanV4() {
  try {
    const userId = '612985af-b040-4c72-8d78-ccbe038973b1';
    console.log('🔧 Corrigindo plano do usuário (v4):', userId);
    
    // 1. Buscar todos os plan_limits do usuário
    const { data: allPlanLimits } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    console.log('\n📊 Todos os plan_limits do usuário:');
    allPlanLimits.forEach((pl, i) => {
      console.log(`${i+1}. ID: ${pl.id}`);
      console.log(`   Plan ID: ${pl.plan_id}`);
      console.log(`   Created: ${pl.created_at}`);
      console.log(`   Período: ${pl.current_period_start} até ${pl.current_period_end}`);
      console.log(`   Limites: ${pl.appointments_limit} agendamentos, ${pl.whatsapp_messages_limit} WhatsApp`);
      console.log(`   Uso: ${pl.appointments_used} agendamentos, ${pl.whatsapp_messages_used} WhatsApp`);
      console.log('');
    });
    
    // 2. Buscar detalhes do plano Pro
    const { data: proPlan } = await supabase
      .from('plans')
      .select('*')
      .eq('name', 'Pro')
      .single();
    
    console.log('📋 Plano Pro:');
    console.log(`   ID: ${proPlan.id}`);
    console.log(`   Nome: ${proPlan.name}`);
    console.log(`   Limites: ${proPlan.appointments_limit} agendamentos, ${proPlan.whatsapp_messages_limit} WhatsApp`);
    
    // 3. Encontrar o plan_limit com plano Pro existente
    const existingProPlan = allPlanLimits.find(pl => pl.plan_id === proPlan.id);
    const mostRecentPlan = allPlanLimits[0];
    
    if (!existingProPlan) {
      console.log('\n❌ Usuário não tem plan_limit com plano Pro. Isso é inesperado.');
      return;
    }
    
    console.log('\n✅ Usuário já tem um plan_limit com plano Pro:');
    console.log(`   ID: ${existingProPlan.id}`);
    console.log(`   Created: ${existingProPlan.created_at}`);
    
    // Verificar se é o mais recente
    if (existingProPlan.id === mostRecentPlan.id) {
      console.log('   ✅ E já é o mais recente! Nenhuma correção necessária.');
      return;
    }
    
    console.log('   ⚠️  Mas não é o mais recente. Vou atualizar para torná-lo atual.');
    
    // 4. Calcular novo período (30 dias a partir de agora)
    const now = new Date();
    const periodStart = now.toISOString();
    const periodEnd = new Date(now.getTime() + (30 * 24 * 60 * 60 * 1000)).toISOString();
    
    console.log('\n🔄 Atualizando plan_limit Pro para ser o mais recente...');
    console.log(`   Novo período: ${periodStart} até ${periodEnd}`);
    
    // 5. Atualizar o plan_limit Pro existente
    const { data: updatedPlanLimit, error: updateError } = await supabase
      .from('plan_limits')
      .update({
        appointments_used: mostRecentPlan.appointments_used, // Preservar uso mais recente
        whatsapp_messages_used: mostRecentPlan.whatsapp_messages_used, // Preservar uso mais recente
        current_period_start: periodStart,
        current_period_end: periodEnd,
        created_at: now.toISOString(), // Atualizar para ser o mais recente
        updated_at: now.toISOString()
      })
      .eq('id', existingProPlan.id)
      .select()
      .single();
    
    if (updateError) {
      console.error('❌ Erro ao atualizar plan_limit:', updateError);
      return;
    }
    
    console.log('✅ Plan_limit Pro atualizado com sucesso!');
    console.log(`   ID: ${updatedPlanLimit.id}`);
    console.log(`   Plan ID: ${updatedPlanLimit.plan_id}`);
    console.log(`   Created: ${updatedPlanLimit.created_at}`);
    console.log(`   Período: ${updatedPlanLimit.current_period_start} até ${updatedPlanLimit.current_period_end}`);
    console.log(`   Limites: ${updatedPlanLimit.appointments_limit} agendamentos, ${updatedPlanLimit.whatsapp_messages_limit} WhatsApp`);
    console.log(`   Uso: ${updatedPlanLimit.appointments_used} agendamentos, ${updatedPlanLimit.whatsapp_messages_used} WhatsApp`);
    
    console.log('\n🎉 SUCESSO: Usuário agora tem o plano Pro como mais recente!');
    console.log(`   ✅ ${proPlan.appointments_limit} agendamentos por mês`);
    console.log(`   ✅ ${proPlan.whatsapp_messages_limit} mensagens WhatsApp por mês`);
    console.log(`   ✅ ${proPlan.clients_limit} clientes`);
    console.log(`   ✅ ${proPlan.services_limit} serviços`);
    
    console.log('\n📝 Nota: O sistema sempre usa o plan_limit mais recente (por created_at).');
    console.log('📝 O plano Pro agora é o mais recente e será usado pelo sistema.');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

fixUserPlanV4();