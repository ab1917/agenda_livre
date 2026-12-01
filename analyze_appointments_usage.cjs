#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function analyzeAppointmentsUsage() {
  console.log('📊 Analisando uso de agendamentos por período de cobrança...\n');

  try {
    // 1. Verificar estrutura da tabela appointments
    console.log('1️⃣ Verificando estrutura da tabela appointments...');
    const { data: appointments, error: appointmentsError } = await supabase
      .from('appointments')
      .select('*')
      .limit(3);

    if (appointmentsError) {
      console.error('❌ Erro ao buscar appointments:', appointmentsError);
      return;
    }

    if (appointments && appointments.length > 0) {
      console.log('📋 Estrutura da tabela appointments:');
      const firstRecord = appointments[0];
      Object.keys(firstRecord).forEach(key => {
        console.log(`   - ${key}: ${typeof firstRecord[key]} (${firstRecord[key]})`);
      });
    }

    // 2. Verificar total de agendamentos por profissional
    console.log('\n2️⃣ Contando agendamentos por profissional...');
    const { data: appointmentCounts, error: countError } = await supabase
      .from('appointments')
      .select('professional_id')
      .not('professional_id', 'is', null);

    if (countError) {
      console.error('❌ Erro ao contar appointments:', countError);
      return;
    }

    // Agrupar por professional_id
    const professionalCounts = {};
    appointmentCounts.forEach(apt => {
      const profId = apt.professional_id;
      professionalCounts[profId] = (professionalCounts[profId] || 0) + 1;
    });

    console.log('📊 Agendamentos por profissional:');
    Object.entries(professionalCounts).forEach(([profId, count]) => {
      console.log(`   - ${profId.substring(0, 8)}...: ${count} agendamentos`);
    });

    // 3. Buscar plan_limits para comparar
    console.log('\n3️⃣ Comparando com plan_limits...');
    const { data: planLimits, error: planError } = await supabase
      .from('plan_limits')
      .select('user_id, appointments_used, appointments_limit, current_period_start, current_period_end')
      .order('updated_at', { ascending: false });

    if (planError) {
      console.error('❌ Erro ao buscar plan_limits:', planError);
      return;
    }

    console.log('📋 Plan limits atuais:');
    for (const limit of planLimits) {
      // Buscar professional_id correspondente
      const { data: professional, error: profError } = await supabase
        .from('professionals')
        .select('id')
        .eq('user_id', limit.user_id)
        .single();

      if (profError || !professional) {
        console.log(`⚠️ Profissional não encontrado para user_id: ${limit.user_id}`);
        continue;
      }

      const professionalId = professional.id;
      
      // Contar agendamentos reais no período
      const { data: periodAppointments, error: periodError } = await supabase
        .from('appointments')
        .select('*')
        .eq('professional_id', professionalId)
        .gte('created_at', limit.current_period_start)
        .lt('created_at', limit.current_period_end);

      if (periodError) {
        console.error(`❌ Erro ao contar appointments do período para ${professionalId}:`, periodError);
        continue;
      }

      const realCount = periodAppointments?.length || 0;
      const recordedCount = limit.appointments_used || 0;
      const syncStatus = realCount === recordedCount ? '✅ SINCRONIZADO' : '❌ DESSINCRONIZADO';

      console.log(`👤 User: ${limit.user_id.substring(0, 8)}...`);
      console.log(`   🔗 Professional: ${professionalId.substring(0, 8)}...`);
      console.log(`   📅 Período: ${limit.current_period_start.split('T')[0]} - ${limit.current_period_end.split('T')[0]}`);
      console.log(`   📊 Agendamentos: ${recordedCount}/${limit.appointments_limit}`);
      console.log(`   🔍 Real vs Registrado: ${realCount} vs ${recordedCount} ${syncStatus}`);
      console.log('');
    }

    // 4. Análise de agendamentos por status
    console.log('4️⃣ Analisando agendamentos por status...');
    const { data: allAppointments, error: allError } = await supabase
      .from('appointments')
      .select('status, created_at, professional_id')
      .order('created_at', { ascending: false })
      .limit(100);

    if (allError) {
      console.error('❌ Erro ao buscar todos os appointments:', allError);
      return;
    }

    // Agrupar por status
    const statusCounts = {};
    allAppointments.forEach(apt => {
      const status = apt.status || 'null';
      statusCounts[status] = (statusCounts[status] || 0) + 1;
    });

    console.log('📋 Agendamentos por status (últimos 100):');
    Object.entries(statusCounts).forEach(([status, count]) => {
      console.log(`   - ${status}: ${count} agendamentos`);
    });

    // 5. Agendamentos dos últimos 30 dias
    console.log('\n5️⃣ Agendamentos dos últimos 30 dias...');
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const { data: recentAppointments, error: recentError } = await supabase
      .from('appointments')
      .select('professional_id, created_at, status')
      .gte('created_at', thirtyDaysAgo.toISOString())
      .order('created_at', { ascending: false });

    if (recentError) {
      console.error('❌ Erro ao buscar appointments recentes:', recentError);
      return;
    }

    console.log(`📊 Total de agendamentos nos últimos 30 dias: ${recentAppointments.length}`);

    // Agrupar por profissional
    const recentByProfessional = {};
    recentAppointments.forEach(apt => {
      const profId = apt.professional_id;
      if (!recentByProfessional[profId]) {
        recentByProfessional[profId] = { total: 0, byStatus: {} };
      }
      recentByProfessional[profId].total++;
      const status = apt.status || 'null';
      recentByProfessional[profId].byStatus[status] = (recentByProfessional[profId].byStatus[status] || 0) + 1;
    });

    console.log('\n👥 Agendamentos por profissional (últimos 30 dias):');
    Object.entries(recentByProfessional).forEach(([profId, data]) => {
      console.log(`   - ${profId.substring(0, 8)}...: ${data.total} agendamentos`);
      Object.entries(data.byStatus).forEach(([status, count]) => {
        console.log(`     └─ ${status}: ${count}`);
      });
    });

    console.log('\n📋 RESUMO PARA SINCRONIZAÇÃO:');
    console.log('═'.repeat(60));
    console.log(`🎯 TOTAL DE AGENDAMENTOS (últimos 30 dias): ${recentAppointments.length}`);
    console.log(`👥 PROFISSIONAIS ATIVOS: ${Object.keys(recentByProfessional).length}`);
    console.log(`📊 PLAN_LIMITS REGISTROS: ${planLimits.length}`);
    
    console.log('\n💡 RECOMENDAÇÕES PARA SINCRONIZAÇÃO:');
    console.log('1. Contar todos os agendamentos no período do ciclo');
    console.log('2. Filtrar por professional_id');
    console.log('3. Considerar todos os status (não filtrar por status)');
    console.log('4. Usar created_at para determinar o período');
    
    console.log('\n🔧 QUERY SUGERIDA PARA PLAN_LIMITS:');
    console.log(`
SELECT COUNT(*) as appointments_used
FROM appointments 
WHERE professional_id = $1 
  AND created_at >= $2 
  AND created_at < $3;
    `);

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

analyzeAppointmentsUsage();