const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function fixUserPlanV3() {
  try {
    const userId = '612985af-b040-4c72-8d78-ccbe038973b1';
    console.log('🔧 Corrigindo plano do usuário (v3):', userId);
    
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
    
    // 3. Verificar se já existe um plan_limit com plano Pro
    const existingProPlan = allPlanLimits.find(pl => pl.plan_id === proPlan.id);
    
    if (existingProPlan) {
      console.log('\n✅ Usuário já tem um plan_limit com plano Pro:');
      console.log(`   ID: ${existingProPlan.id}`);
      console.log(`   Created: ${existingProPlan.created_at}`);
      
      // Verificar se é o mais recente
      const mostRecent = allPlanLimits[0];
      if (existingProPlan.id === mostRecent.id) {
        console.log('   ✅ E é o mais recente! Nenhuma correção necessária.');
        return;
      } else {
        console.log('   ⚠️  Mas não é o mais recente. Vou criar um novo registro Pro.');
      }
    }
    
    // 4. Pegar o plan_limit mais recente para preservar o uso atual
    const currentPlanLimit = allPlanLimits[0];
    
    console.log('\n🔄 Criando novo plan_limit com plano Pro...');
    
    // 5. Calcular período atual (30 dias a partir de agora)
    const now = new Date();
    const periodStart = now.toISOString();
    const periodEnd = new Date(now.getTime() + (30 * 24 * 60 * 60 * 1000)).toISOString();
    
    console.log(`   Período: ${periodStart} até ${periodEnd}`);
    
    // 6. Criar novo plan_limit com plano Pro
    const { data: newPlanLimit, error: insertError } = await supabase
      .from('plan_limits')
      .insert({
        user_id: userId,
        plan_id: proPlan.id,
        appointments_limit: proPlan.appointments_limit,
        appointments_used: currentPlanLimit.appointments_used, // Preservar uso atual
        clients_limit: proPlan.clients_limit,
        services_limit: proPlan.services_limit,
        whatsapp_messages_limit: proPlan.whatsapp_messages_limit,
        whatsapp_messages_used: currentPlanLimit.whatsapp_messages_used, // Preservar uso atual
        current_period_start: periodStart,
        current_period_end: periodEnd,
        created_at: now.toISOString(),
        updated_at: now.toISOString()
      })
      .select()
      .single();
    
    if (insertError) {
      console.error('❌ Erro ao criar novo plan_limit:', insertError);
      return;
    }
    
    console.log('✅ Novo plan_limit criado com sucesso!');
    console.log(`   ID: ${newPlanLimit.id}`);
    console.log(`   Plan ID: ${newPlanLimit.plan_id}`);
    console.log(`   Período: ${newPlanLimit.current_period_start} até ${newPlanLimit.current_period_end}`);
    console.log(`   Limites: ${newPlanLimit.appointments_limit} agendamentos, ${newPlanLimit.whatsapp_messages_limit} WhatsApp`);
    console.log(`   Uso: ${newPlanLimit.appointments_used} agendamentos, ${newPlanLimit.whatsapp_messages_used} WhatsApp`);
    
    console.log('\n🎉 SUCESSO: Usuário agora tem um novo plan_limit com plano Pro!');
    console.log(`   ✅ ${proPlan.appointments_limit} agendamentos por mês`);
    console.log(`   ✅ ${proPlan.whatsapp_messages_limit} mensagens WhatsApp por mês`);
    console.log(`   ✅ ${proPlan.clients_limit} clientes`);
    console.log(`   ✅ ${proPlan.services_limit} serviços`);
    
    console.log('\n📝 Nota: O sistema sempre usa o plan_limit mais recente (por created_at).');
    console.log('📝 O novo período de 30 dias começou agora e vai até:', periodEnd);
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

fixUserPlanV3();