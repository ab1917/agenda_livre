#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function syncPlanLimitsAppointments() {
  console.log('🔄 Sincronizando métricas de agendamentos no plan_limits...\n');

  try {
    // 1. Buscar todos os registros de plan_limits
    const { data: planLimits, error: planError } = await supabase
      .from('plan_limits')
      .select('*')
      .order('created_at', { ascending: false });

    if (planError) {
      console.error('❌ Erro ao buscar plan_limits:', planError);
      return;
    }

    console.log(`📊 Encontrados ${planLimits.length} registros de plan_limits\n`);

    let totalUpdated = 0;
    let totalSynced = 0;

    // 2. Para cada registro, calcular os agendamentos reais
    for (const limit of planLimits) {
      const { user_id, current_period_start, current_period_end } = limit;
      
      console.log(`👤 Processando usuário: ${user_id}`);
      console.log(`📅 Período: ${current_period_start} até ${current_period_end}`);

      // Primeiro, buscar o professional_id correspondente ao user_id
      const { data: professional, error: profError } = await supabase
        .from('professionals')
        .select('id')
        .eq('user_id', user_id)
        .single();

      if (profError || !professional) {
        console.log(`⚠️ Profissional não encontrado para user_id: ${user_id}`);
        console.log('─'.repeat(50));
        continue;
      }

      const professional_id = professional.id;
      console.log(`🔗 Mapeamento: user_id -> professional_id (${professional_id.substring(0, 8)}...)`);

      // Contar agendamentos no período
      const { data: appointments, error: aptError } = await supabase
        .from('appointments')
        .select('*')
        .eq('professional_id', professional_id)
        .gte('created_at', current_period_start)
        .lt('created_at', current_period_end);

      if (aptError) {
        console.error(`❌ Erro ao contar agendamentos para professional_id ${professional_id}:`, aptError);
        continue;
      }

      const actualAppointmentCount = appointments?.length || 0;
      const currentCount = limit.appointments_used || 0;

      console.log(`📅 Agendamentos reais no período: ${actualAppointmentCount}`);
      console.log(`📅 Contagem atual no plan_limits: ${currentCount}`);

      // Atualizar apenas se houver diferença
      if (actualAppointmentCount !== currentCount) {
        const { error: updateError } = await supabase
          .from('plan_limits')
          .update({ 
            appointments_used: actualAppointmentCount,
            updated_at: new Date().toISOString()
          })
          .eq('id', limit.id);

        if (updateError) {
          console.error(`❌ Erro ao atualizar plan_limits ${limit.id}:`, updateError);
        } else {
          console.log(`✅ Atualizado: ${currentCount} → ${actualAppointmentCount}`);
          totalUpdated++;
        }
      } else {
        console.log(`✅ Já sincronizado (${actualAppointmentCount})`);
        totalSynced++;
      }

      console.log('─'.repeat(50));
    }

    // 3. Verificar resultado final
    console.log('\n📊 VERIFICAÇÃO FINAL...');
    
    const { data: updatedLimits, error: finalError } = await supabase
      .from('plan_limits')
      .select('user_id, appointments_used, appointments_limit, current_period_start, current_period_end')
      .order('updated_at', { ascending: false });

    if (finalError) {
      console.error('❌ Erro na verificação final:', finalError);
      return;
    }

    console.log('\n📋 RESUMO FINAL:');
    console.log('═'.repeat(60));
    
    let totalAppointments = 0;
    let recordsWithAppointments = 0;

    for (const limit of updatedLimits) {
      const count = limit.appointments_used || 0;
      totalAppointments += count;
      
      if (count > 0) {
        recordsWithAppointments++;
        console.log(`👤 ${limit.user_id.substring(0, 8)}...`);
        console.log(`   📅 Agendamentos: ${count}/${limit.appointments_limit}`);
        console.log(`   📅 Período: ${limit.current_period_start.split('T')[0]} - ${limit.current_period_end.split('T')[0]}`);
        console.log('');
      }
    }

    console.log(`🎯 TOTAL DE AGENDAMENTOS SINCRONIZADOS: ${totalAppointments}`);
    console.log(`📊 REGISTROS ATUALIZADOS: ${totalUpdated}`);
    console.log(`📊 REGISTROS JÁ SINCRONIZADOS: ${totalSynced}`);
    console.log(`👥 USUÁRIOS COM AGENDAMENTOS: ${recordsWithAppointments}`);
    console.log('✅ Sincronização de agendamentos concluída com sucesso!');

    // 4. Verificar usuários próximos do limite
    console.log('\n⚠️ USUÁRIOS PRÓXIMOS DO LIMITE DE AGENDAMENTOS (>80%):');
    console.log('═'.repeat(60));

    const nearLimit = updatedLimits.filter(limit => {
      const usage = (limit.appointments_used / limit.appointments_limit) * 100;
      return usage > 80 && limit.appointments_limit < 999999; // Ignorar planos ilimitados
    });

    if (nearLimit.length === 0) {
      console.log('✅ Nenhum usuário próximo do limite de agendamentos');
    } else {
      for (const limit of nearLimit) {
        const usage = ((limit.appointments_used / limit.appointments_limit) * 100).toFixed(1);
        const { data: user } = await supabase
          .from('users')
          .select('email')
          .eq('id', limit.user_id)
          .single();

        console.log(`⚠️ ${user?.email}: ${usage}% (${limit.appointments_used}/${limit.appointments_limit})`);
      }
    }

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

// Executar
syncPlanLimitsAppointments();