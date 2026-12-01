const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function checkCurrentPlanLimit() {
  try {
    const userId = '612985af-b040-4c72-8d78-ccbe038973b1';
    console.log('🔍 Verificando plan_limits do usuário:', userId);
    
    // 1. Buscar todos os plan_limits ordenados por created_at
    const { data: allPlanLimits } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    console.log('\n📊 Plan limits ordenados por created_at (mais recente primeiro):');
    allPlanLimits.forEach((pl, i) => {
      console.log(`${i+1}. ID: ${pl.id}`);
      console.log(`   Plan ID: ${pl.plan_id}`);
      console.log(`   Created: ${pl.created_at}`);
      console.log(`   Limites: ${pl.appointments_limit} agendamentos, ${pl.whatsapp_messages_limit} WhatsApp`);
      console.log(`   Uso: ${pl.appointments_used} agendamentos, ${pl.whatsapp_messages_used} WhatsApp`);
      console.log('');
    });
    
    // 2. Verificar qual é retornado pelo método do DashboardMetricsService
    const { data: currentPlanLimit } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    console.log('📋 Plan limit retornado pelo DashboardMetricsService:');
    console.log(`   ID: ${currentPlanLimit.id}`);
    console.log(`   Plan ID: ${currentPlanLimit.plan_id}`);
    console.log(`   Created: ${currentPlanLimit.created_at}`);
    console.log(`   Limites: ${currentPlanLimit.appointments_limit} agendamentos, ${currentPlanLimit.whatsapp_messages_limit} WhatsApp`);
    console.log(`   Período: ${currentPlanLimit.current_period_start} até ${currentPlanLimit.current_period_end}`);
    
    // 3. Verificar se é o plano Pro
    const isProPlan = currentPlanLimit.plan_id === '4db720f7-11e5-4187-9553-18c27dec3c9a';
    console.log(`\n🎯 Status:`);
    console.log(`   É plano Pro? ${isProPlan ? '✅ SIM' : '❌ NÃO'}`);
    console.log(`   Limite WhatsApp: ${currentPlanLimit.whatsapp_messages_limit}`);
    
    if (!isProPlan) {
      console.log('\n⚠️ PROBLEMA: O plan_limit mais recente não é o plano Pro!');
      console.log('   Isso explica por que o sistema está mostrando limite 0.');
      
      // Encontrar o plan_limit Pro
      const proPlanLimit = allPlanLimits.find(pl => pl.plan_id === '4db720f7-11e5-4187-9553-18c27dec3c9a');
      if (proPlanLimit) {
        console.log('\n📋 Plan limit Pro encontrado:');
        console.log(`   ID: ${proPlanLimit.id}`);
        console.log(`   Created: ${proPlanLimit.created_at}`);
        console.log(`   Posição na lista: ${allPlanLimits.findIndex(pl => pl.id === proPlanLimit.id) + 1}`);
      }
    } else {
      console.log('\n✅ CORRETO: O plan_limit mais recente é o plano Pro!');
    }
    
  } catch (error) {
    console.error('❌ Erro:', error);
  }
}

checkCurrentPlanLimit();