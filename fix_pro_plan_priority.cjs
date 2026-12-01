const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function fixProPlanPriority() {
  try {
    const userId = '612985af-b040-4c72-8d78-ccbe038973b1';
    const proPlanId = '4db720f7-11e5-4187-9553-18c27dec3c9a';
    
    console.log('🔧 Corrigindo prioridade do plano Pro para o usuário:', userId);
    
    // 1. Buscar o plan_limit do plano Free mais recente
    const { data: freePlanLimit } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', userId)
      .eq('id', '09b752ac-89ce-48dc-9fdc-b7be64a57133')
      .single();
    
    console.log('\n📋 Plan limit Free atual:');
    console.log(`   ID: ${freePlanLimit.id}`);
    console.log(`   Created: ${freePlanLimit.created_at}`);
    console.log(`   Limites: ${freePlanLimit.appointments_limit} agendamentos, ${freePlanLimit.whatsapp_messages_limit} WhatsApp`);
    
    // 2. Buscar o plan_limit do plano Pro
    const { data: proPlanLimit } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', userId)
      .eq('plan_id', proPlanId)
      .single();
    
    console.log('\n📋 Plan limit Pro atual:');
    console.log(`   ID: ${proPlanLimit.id}`);
    console.log(`   Created: ${proPlanLimit.created_at}`);
    console.log(`   Limites: ${proPlanLimit.appointments_limit} agendamentos, ${proPlanLimit.whatsapp_messages_limit} WhatsApp`);
    
    // 3. Calcular nova data para o plano Pro (1 minuto após o Free)
    const freePlanDate = new Date(freePlanLimit.created_at);
    const newProPlanDate = new Date(freePlanDate.getTime() + 60000); // +1 minuto
    
    console.log('\n📅 Novas datas:');
    console.log(`   Free plan: ${freePlanDate.toISOString()}`);
    console.log(`   Pro plan (nova): ${newProPlanDate.toISOString()}`);
    
    // 4. Calcular novo período de 30 dias a partir da nova data
    const newPeriodStart = newProPlanDate;
    const newPeriodEnd = new Date(newPeriodStart.getTime() + (30 * 24 * 60 * 60 * 1000));
    
    console.log(`   Período Pro: ${newPeriodStart.toISOString()} até ${newPeriodEnd.toISOString()}`);
    
    // 5. Atualizar o plan_limit Pro
    const { data: updatedProPlan, error } = await supabase
      .from('plan_limits')
      .update({
        created_at: newProPlanDate.toISOString(),
        updated_at: new Date().toISOString(),
        current_period_start: newPeriodStart.toISOString(),
        current_period_end: newPeriodEnd.toISOString()
      })
      .eq('id', proPlanLimit.id)
      .select()
      .single();
    
    if (error) {
      throw error;
    }
    
    console.log('\n✅ Plan limit Pro atualizado com sucesso!');
    console.log(`   ID: ${updatedProPlan.id}`);
    console.log(`   Nova data: ${updatedProPlan.created_at}`);
    console.log(`   Período: ${updatedProPlan.current_period_start} até ${updatedProPlan.current_period_end}`);
    
    // 6. Verificar a nova ordem
    const { data: allPlanLimits } = await supabase
      .from('plan_limits')
      .select('id, plan_id, created_at, whatsapp_messages_limit')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    console.log('\n📊 Nova ordem dos plan_limits:');
    allPlanLimits.forEach((pl, i) => {
      const planType = pl.plan_id === proPlanId ? 'PRO' : 
                      pl.plan_id === 'b0473c65-ab8f-4acb-bb21-0573b1eaab3b' ? 'FREE' : 'OUTRO';
      console.log(`   ${i+1}. ${planType} - ${pl.created_at} - Limite WhatsApp: ${pl.whatsapp_messages_limit}`);
    });
    
    const isProFirst = allPlanLimits[0].plan_id === proPlanId;
    console.log(`\n🎯 Status final: ${isProFirst ? '✅ PRO é o mais recente' : '❌ PRO ainda não é o mais recente'}`);
    
  } catch (error) {
    console.error('❌ Erro:', error);
  }
}

fixProPlanPriority();