import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkAppointmentCount() {
  try {
    console.log('🔍 Verificando contagem de agendamentos...\n');

    // Buscar todos os usuários com plano Start
    const { data: professionals, error: profError } = await supabase
      .from('professionals')
      .select('id, user_id, plan, name')
      .eq('plan', 'start');

    if (profError) {
      console.error('❌ Erro ao buscar profissionais:', profError);
      return;
    }

    console.log(`📋 Encontrados ${professionals.length} profissionais com plano Start\n`);

    for (const prof of professionals) {
      console.log(`\n👤 Profissional: ${prof.name} (${prof.id})`);
      console.log(`   User ID: ${prof.user_id}`);

      // Buscar plan_limits
      const { data: planLimits, error: limitsError } = await supabase
        .from('plan_limits')
        .select('*')
        .eq('user_id', prof.user_id)
        .order('updated_at', { ascending: false })
        .limit(1)
        .single();

      if (limitsError) {
        console.log('   ⚠️  Sem plan_limits encontrado');
      } else {
        console.log(`   📊 Plan Limits:`);
        console.log(`      - Appointments Used: ${planLimits.appointments_used}`);
        console.log(`      - Appointments Limit: ${planLimits.appointments_limit}`);
        console.log(`      - Ciclo: ${planLimits.current_period_start} até ${planLimits.current_period_end}`);
      }

      // Contar agendamentos reais no ciclo
      if (planLimits) {
        const { count: realCount, error: countError } = await supabase
          .from('appointments')
          .select('*', { count: 'exact', head: true })
          .eq('professional_id', prof.id)
          .gte('created_at', planLimits.current_period_start)
          .lte('created_at', planLimits.current_period_end);

        if (!countError) {
          console.log(`   ✅ Agendamentos Reais no Ciclo: ${realCount}`);
          
          if (realCount !== planLimits.appointments_used) {
            console.log(`   ⚠️  DIVERGÊNCIA! Plan Limits mostra ${planLimits.appointments_used} mas existem ${realCount} agendamentos reais`);
          }
        }
      }

      // Contar todos os agendamentos
      const { count: totalCount, error: totalError } = await supabase
        .from('appointments')
        .select('*', { count: 'exact', head: true })
        .eq('professional_id', prof.id);

      if (!totalError) {
        console.log(`   📈 Total de Agendamentos (todos os tempos): ${totalCount}`);
      }
    }

    console.log('\n✅ Verificação concluída!');

  } catch (error) {
    console.error('❌ Erro:', error);
  }
}

checkAppointmentCount();
