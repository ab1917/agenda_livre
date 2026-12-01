#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function verifyAppointmentsSyncStatus() {
  console.log('🔍 VERIFICAÇÃO FINAL: Status da Sincronização de Agendamentos\n');

  try {
    // 1. Verificar plan_limits com agendamentos > 0
    const { data: activeLimits, error: limitsError } = await supabase
      .from('plan_limits')
      .select(`
        id,
        user_id,
        appointments_used,
        appointments_limit,
        current_period_start,
        current_period_end
      `)
      .gt('appointments_used', 0)
      .order('appointments_used', { ascending: false });

    if (limitsError) {
      console.error('❌ Erro ao buscar plan_limits:', limitsError);
      return;
    }

    console.log('📊 PLAN_LIMITS COM AGENDAMENTOS ATIVOS:');
    console.log('═'.repeat(70));

    for (const limit of activeLimits) {
      // Buscar dados do usuário
      const { data: user, error: userError } = await supabase
        .from('users')
        .select('email')
        .eq('id', limit.user_id)
        .single();

      // Buscar professional_id
      const { data: professional, error: profError } = await supabase
        .from('professionals')
        .select('id')
        .eq('user_id', limit.user_id)
        .single();

      const userEmail = user?.email || 'Email não encontrado';
      const professionalId = professional?.id || 'Professional não encontrado';

      console.log(`👤 Usuário: ${userEmail}`);
      console.log(`   🆔 User ID: ${limit.user_id}`);
      console.log(`   🆔 Professional ID: ${professionalId.substring(0, 8)}...`);
      console.log(`   📅 Agendamentos: ${limit.appointments_used}/${limit.appointments_limit}`);
      console.log(`   📅 Período: ${limit.current_period_start.split('T')[0]} até ${limit.current_period_end.split('T')[0]}`);

      // Verificar se a contagem está correta
      if (professional) {
        const { data: appointments, error: aptError } = await supabase
          .from('appointments')
          .select('*')
          .eq('professional_id', professional.id)
          .gte('created_at', limit.current_period_start)
          .lt('created_at', limit.current_period_end);

        const realCount = appointments?.length || 0;
        const syncStatus = realCount === limit.appointments_used ? '✅ SINCRONIZADO' : '❌ DESSINCRONIZADO';
        
        console.log(`   🔍 Verificação: ${syncStatus} (real: ${realCount}, registrado: ${limit.appointments_used})`);

        // Mostrar alguns agendamentos recentes
        if (appointments && appointments.length > 0) {
          console.log(`   📋 Últimos agendamentos:`);
          appointments.slice(-3).forEach((apt, index) => {
            console.log(`     ${index + 1}. ${apt.client_name} - ${apt.appointment_date} ${apt.appointment_time} (${apt.status})`);
          });
        }
      }

      // Calcular porcentagem de uso
      const usagePercent = ((limit.appointments_used / limit.appointments_limit) * 100).toFixed(1);
      const usageStatus = usagePercent > 80 ? '⚠️ PRÓXIMO DO LIMITE' : '✅ OK';
      console.log(`   📊 Uso: ${usagePercent}% ${usageStatus}`);

      console.log('');
    }

    // 2. Resumo geral
    const totalAppointments = activeLimits.reduce((sum, limit) => sum + limit.appointments_used, 0);
    const totalUsers = activeLimits.length;

    console.log('📋 RESUMO GERAL:');
    console.log('═'.repeat(50));
    console.log(`👥 Usuários com agendamentos: ${totalUsers}`);
    console.log(`📅 Total de agendamentos sincronizados: ${totalAppointments}`);
    console.log(`📊 Média de agendamentos por usuário: ${totalUsers > 0 ? (totalAppointments / totalUsers).toFixed(1) : 0}`);

    // 3. Verificar usuários que excederam o limite
    console.log('\n🚨 USUÁRIOS QUE EXCEDERAM O LIMITE:');
    console.log('═'.repeat(50));

    const overLimit = activeLimits.filter(limit => {
      return limit.appointments_used > limit.appointments_limit && limit.appointments_limit < 999999;
    });

    if (overLimit.length === 0) {
      console.log('✅ Nenhum usuário excedeu o limite');
    } else {
      for (const limit of overLimit) {
        const excess = limit.appointments_used - limit.appointments_limit;
        const { data: user } = await supabase
          .from('users')
          .select('email')
          .eq('id', limit.user_id)
          .single();

        console.log(`🚨 ${user?.email}: ${limit.appointments_used}/${limit.appointments_limit} (+${excess} excesso)`);
      }
    }

    // 4. Verificar usuários próximos do limite (>80%)
    console.log('\n⚠️ USUÁRIOS PRÓXIMOS DO LIMITE (>80%):');
    console.log('═'.repeat(50));

    const nearLimit = activeLimits.filter(limit => {
      const usage = (limit.appointments_used / limit.appointments_limit) * 100;
      return usage > 80 && usage <= 100 && limit.appointments_limit < 999999;
    });

    if (nearLimit.length === 0) {
      console.log('✅ Nenhum usuário próximo do limite');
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

    // 5. Estatísticas por status de agendamento
    console.log('\n📊 ESTATÍSTICAS POR STATUS (últimos 30 dias):');
    console.log('═'.repeat(50));

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const { data: recentAppointments, error: recentError } = await supabase
      .from('appointments')
      .select('status')
      .gte('created_at', thirtyDaysAgo.toISOString());

    if (!recentError && recentAppointments) {
      const statusCounts = {};
      recentAppointments.forEach(apt => {
        const status = apt.status || 'null';
        statusCounts[status] = (statusCounts[status] || 0) + 1;
      });

      Object.entries(statusCounts).forEach(([status, count]) => {
        const percentage = ((count / recentAppointments.length) * 100).toFixed(1);
        console.log(`   ${status}: ${count} (${percentage}%)`);
      });
    }

    console.log('\n✅ VERIFICAÇÃO CONCLUÍDA COM SUCESSO!');

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

verifyAppointmentsSyncStatus();