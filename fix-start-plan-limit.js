import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function fixStartPlanLimit() {
  try {
    console.log('🔧 Corrigindo limite do plano Start...\n');

    // Buscar profissional com plano Start
    const { data: prof, error: profError } = await supabase
      .from('professionals')
      .select('id, user_id, plan, name')
      .eq('plan', 'start')
      .single();

    if (profError) {
      console.error('❌ Erro ao buscar profissional:', profError);
      return;
    }

    console.log(`👤 Profissional: ${prof.name}`);
    console.log(`   Plano: ${prof.plan.toUpperCase()}`);

    // Buscar plan_limits atual
    const { data: planLimits, error: limitsError } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', prof.user_id)
      .order('updated_at', { ascending: false })
      .limit(1)
      .single();

    if (limitsError) {
      console.error('❌ Erro ao buscar plan_limits:', limitsError);
      return;
    }

    console.log(`\n📊 Limite Atual: ${planLimits.appointments_limit} agendamentos`);
    console.log(`   Usado: ${planLimits.appointments_used} agendamentos`);

    if (planLimits.appointments_limit !== 100) {
      console.log(`\n⚠️  LIMITE INCORRETO!`);
      console.log(`   Atual: ${planLimits.appointments_limit}`);
      console.log(`   Correto: 100`);
      console.log(`\n🔧 Corrigindo...`);

      // Atualizar para 100 agendamentos
      const { error: updateError } = await supabase
        .from('plan_limits')
        .update({ 
          appointments_limit: 100,
          updated_at: new Date().toISOString()
        })
        .eq('id', planLimits.id);

      if (updateError) {
        console.error('❌ Erro ao atualizar:', updateError);
      } else {
        console.log(`✅ Limite corrigido com sucesso!`);
        console.log(`   Novo limite: 100 agendamentos`);
        console.log(`   Usado: ${planLimits.appointments_used}/100`);
        console.log(`   Disponível: ${100 - planLimits.appointments_used}`);
      }
    } else {
      console.log(`\n✅ Limite já está correto (100 agendamentos)!`);
    }

  } catch (error) {
    console.error('❌ Erro:', error);
  }
}

fixStartPlanLimit();
