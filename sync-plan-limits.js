import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function syncPlanLimits() {
  try {
    console.log('🔄 Sincronizando plan_limits com dados reais...\n');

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

    // Buscar plan_limits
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

    console.log(`\n📊 Plan Limits Atual:`);
    console.log(`   - Appointments Used: ${planLimits.appointments_used}`);
    console.log(`   - Ciclo: ${planLimits.current_period_start} até ${planLimits.current_period_end}`);

    // Contar agendamentos reais no ciclo
    const { count: realCount, error: countError } = await supabase
      .from('appointments')
      .select('*', { count: 'exact', head: true })
      .eq('professional_id', prof.id)
      .gte('created_at', planLimits.current_period_start)
      .lte('created_at', planLimits.current_period_end);

    if (countError) {
      console.error('❌ Erro ao contar agendamentos:', countError);
      return;
    }

    console.log(`\n✅ Agendamentos Reais no Ciclo: ${realCount}`);

    if (realCount !== planLimits.appointments_used) {
      console.log(`\n⚠️  DIVERGÊNCIA DETECTADA!`);
      console.log(`   Plan Limits: ${planLimits.appointments_used}`);
      console.log(`   Real: ${realCount}`);
      console.log(`\n🔧 Corrigindo...`);

      // Atualizar plan_limits com valor correto
      const { error: updateError } = await supabase
        .from('plan_limits')
        .update({ 
          appointments_used: realCount,
          updated_at: new Date().toISOString()
        })
        .eq('id', planLimits.id);

      if (updateError) {
        console.error('❌ Erro ao atualizar:', updateError);
      } else {
        console.log(`✅ Plan Limits atualizado com sucesso!`);
        console.log(`   Novo valor: ${realCount}`);
      }
    } else {
      console.log(`\n✅ Valores estão sincronizados!`);
    }

  } catch (error) {
    console.error('❌ Erro:', error);
  }
}

syncPlanLimits();
