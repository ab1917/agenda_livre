#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

function isRealAppointment(appointment) {
  // Critérios para identificar agendamentos reais
  const isTestName = appointment.client_name && (
    appointment.client_name.toLowerCase().includes('teste') ||
    appointment.client_name.toLowerCase().includes('test') ||
    appointment.client_name.toLowerCase().includes('cliente') ||
    appointment.client_name.match(/^cliente \d+/i) ||
    appointment.client_name === 'Jose das Coves' // Nome comum em testes
  );

  const isValidPhone = appointment.client_phone && 
    appointment.client_phone.length >= 10 && 
    !appointment.client_phone.includes('123456789') &&
    !appointment.client_phone.includes('000000000');

  const appointmentDate = new Date(appointment.appointment_date);
  const now = new Date();
  const oneYearAgo = new Date();
  oneYearAgo.setFullYear(now.getFullYear() - 1);
  const oneYearFromNow = new Date();
  oneYearFromNow.setFullYear(now.getFullYear() + 1);

  const isReasonableDate = appointmentDate >= oneYearAgo && appointmentDate <= oneYearFromNow;

  // Considerar real se:
  // - Não é nome de teste
  // - Tem telefone válido
  // - Data é razoável
  return !isTestName && isValidPhone && isReasonableDate;
}

async function syncPlanLimitsRealAppointments() {
  console.log('🔄 Sincronizando métricas com APENAS agendamentos REAIS...\n');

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
    let totalRealAppointments = 0;

    // 2. Para cada registro, calcular os agendamentos REAIS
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

      // Buscar TODOS os agendamentos no período (para filtrar depois)
      const { data: allAppointments, error: aptError } = await supabase
        .from('appointments')
        .select('*')
        .eq('professional_id', professional_id)
        .gte('created_at', current_period_start)
        .lt('created_at', current_period_end);

      if (aptError) {
        console.error(`❌ Erro ao buscar agendamentos para professional_id ${professional_id}:`, aptError);
        continue;
      }

      // Filtrar apenas agendamentos REAIS
      const realAppointments = (allAppointments || []).filter(isRealAppointment);
      
      const actualRealCount = realAppointments.length;
      const currentCount = limit.appointments_used || 0;
      const totalInPeriod = allAppointments?.length || 0;

      console.log(`📅 Total de agendamentos no período: ${totalInPeriod}`);
      console.log(`📅 Agendamentos REAIS no período: ${actualRealCount}`);
      console.log(`📅 Contagem atual no plan_limits: ${currentCount}`);

      // Mostrar alguns exemplos de agendamentos reais
      if (realAppointments.length > 0) {
        console.log(`📋 Exemplos de agendamentos REAIS:`);
        realAppointments.slice(0, 3).forEach((apt, index) => {
          console.log(`   ${index + 1}. ${apt.client_name} - ${apt.client_phone} - ${apt.appointment_date}`);
        });
      }

      totalRealAppointments += actualRealCount;

      // Atualizar apenas se houver diferença
      if (actualRealCount !== currentCount) {
        const { error: updateError } = await supabase
          .from('plan_limits')
          .update({ 
            appointments_used: actualRealCount,
            updated_at: new Date().toISOString()
          })
          .eq('id', limit.id);

        if (updateError) {
          console.error(`❌ Erro ao atualizar plan_limits ${limit.id}:`, updateError);
        } else {
          console.log(`✅ Atualizado: ${currentCount} → ${actualRealCount} (apenas dados reais)`);
          totalUpdated++;
        }
      } else {
        console.log(`✅ Já sincronizado (${actualRealCount} agendamentos reais)`);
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

    console.log('\n📋 RESUMO FINAL (APENAS AGENDAMENTOS REAIS):');
    console.log('═'.repeat(60));
    
    let totalSyncedAppointments = 0;
    let recordsWithAppointments = 0;

    for (const limit of updatedLimits) {
      const count = limit.appointments_used || 0;
      totalSyncedAppointments += count;
      
      if (count > 0) {
        recordsWithAppointments++;
        
        // Buscar email do usuário
        const { data: user } = await supabase
          .from('users')
          .select('email')
          .eq('id', limit.user_id)
          .single();

        console.log(`👤 ${user?.email || limit.user_id.substring(0, 8) + '...'}`);
        console.log(`   📅 Agendamentos REAIS: ${count}/${limit.appointments_limit}`);
        console.log(`   📅 Período: ${limit.current_period_start.split('T')[0]} - ${limit.current_period_end.split('T')[0]}`);
        
        const usagePercent = ((count / limit.appointments_limit) * 100).toFixed(1);
        const usageStatus = usagePercent > 80 ? '⚠️ PRÓXIMO DO LIMITE' : '✅ OK';
        console.log(`   📊 Uso: ${usagePercent}% ${usageStatus}`);
        console.log('');
      }
    }

    console.log(`🎯 TOTAL DE AGENDAMENTOS REAIS SINCRONIZADOS: ${totalSyncedAppointments}`);
    console.log(`📊 REGISTROS ATUALIZADOS: ${totalUpdated}`);
    console.log(`📊 REGISTROS JÁ SINCRONIZADOS: ${totalSynced}`);
    console.log(`👥 USUÁRIOS COM AGENDAMENTOS REAIS: ${recordsWithAppointments}`);
    console.log('✅ Sincronização de agendamentos REAIS concluída com sucesso!');

    // 4. Verificar usuários próximos do limite (apenas dados reais)
    console.log('\n⚠️ USUÁRIOS PRÓXIMOS DO LIMITE (>80% - DADOS REAIS):');
    console.log('═'.repeat(60));

    const nearLimit = updatedLimits.filter(limit => {
      const usage = (limit.appointments_used / limit.appointments_limit) * 100;
      return usage > 80 && limit.appointments_limit < 999999 && limit.appointments_used > 0;
    });

    if (nearLimit.length === 0) {
      console.log('✅ Nenhum usuário próximo do limite (considerando apenas dados reais)');
    } else {
      for (const limit of nearLimit) {
        const usage = ((limit.appointments_used / limit.appointments_limit) * 100).toFixed(1);
        const { data: user } = await supabase
          .from('users')
          .select('email')
          .eq('id', limit.user_id)
          .single();

        console.log(`⚠️ ${user?.email}: ${usage}% (${limit.appointments_used}/${limit.appointments_limit} agendamentos reais)`);
      }
    }

    console.log('\n💡 CRITÉRIOS APLICADOS PARA AGENDAMENTOS REAIS:');
    console.log('   ✅ Nome do cliente não é genérico (Cliente X, teste, etc.)');
    console.log('   ✅ Telefone válido (>= 10 dígitos, não sequencial)');
    console.log('   ✅ Data de agendamento dentro de 1 ano');
    console.log('   ✅ Excluídos nomes como "Jose das Coves" (comum em testes)');

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

// Executar
syncPlanLimitsRealAppointments();