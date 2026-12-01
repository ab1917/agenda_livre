#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function analyzeRealAppointmentsOnly() {
  console.log('📊 Analisando APENAS agendamentos REAIS da tabela appointments...\n');

  try {
    // 1. Buscar todos os agendamentos e analisar quais são reais
    console.log('1️⃣ Verificando todos os agendamentos para identificar dados reais...');
    const { data: allAppointments, error: appointmentsError } = await supabase
      .from('appointments')
      .select('*')
      .order('created_at', { ascending: false });

    if (appointmentsError) {
      console.error('❌ Erro ao buscar appointments:', appointmentsError);
      return;
    }

    console.log(`📋 Total de registros na tabela appointments: ${allAppointments.length}`);

    // 2. Filtrar agendamentos reais (excluir dados de teste)
    const realAppointments = allAppointments.filter(apt => {
      // Critérios para identificar agendamentos reais:
      // - Nome do cliente não é genérico/teste
      // - Email válido (se preenchido)
      // - Telefone válido
      // - Data de agendamento não é muito antiga ou futura demais
      
      const isTestName = apt.client_name && (
        apt.client_name.toLowerCase().includes('teste') ||
        apt.client_name.toLowerCase().includes('test') ||
        apt.client_name.toLowerCase().includes('cliente') ||
        apt.client_name.match(/^cliente \d+/i) ||
        apt.client_name === 'Jose das Coves' // Nome que aparece muito nos testes
      );

      const isValidPhone = apt.client_phone && 
        apt.client_phone.length >= 10 && 
        !apt.client_phone.includes('123456789') &&
        !apt.client_phone.includes('000000000');

      const appointmentDate = new Date(apt.appointment_date);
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
    });

    console.log(`📊 Agendamentos REAIS identificados: ${realAppointments.length}`);
    console.log(`📊 Agendamentos de TESTE filtrados: ${allAppointments.length - realAppointments.length}`);

    // 3. Analisar agendamentos reais por profissional
    console.log('\n2️⃣ Agendamentos REAIS por profissional...');
    const realByProfessional = {};
    realAppointments.forEach(apt => {
      const profId = apt.professional_id;
      if (!realByProfessional[profId]) {
        realByProfessional[profId] = [];
      }
      realByProfessional[profId].push(apt);
    });

    console.log('📊 Distribuição de agendamentos REAIS:');
    Object.entries(realByProfessional).forEach(([profId, appointments]) => {
      console.log(`   - ${profId.substring(0, 8)}...: ${appointments.length} agendamentos reais`);
      
      // Mostrar alguns exemplos
      if (appointments.length > 0) {
        console.log(`     Exemplos:`);
        appointments.slice(0, 3).forEach((apt, index) => {
          console.log(`       ${index + 1}. ${apt.client_name} - ${apt.client_phone} - ${apt.appointment_date}`);
        });
      }
    });

    // 4. Comparar com plan_limits usando apenas dados reais
    console.log('\n3️⃣ Comparando agendamentos REAIS com plan_limits...');
    const { data: planLimits, error: planError } = await supabase
      .from('plan_limits')
      .select('user_id, appointments_used, appointments_limit, current_period_start, current_period_end')
      .order('updated_at', { ascending: false });

    if (planError) {
      console.error('❌ Erro ao buscar plan_limits:', planError);
      return;
    }

    for (const limit of planLimits.slice(0, 10)) { // Limitar para não sobrecarregar
      // Buscar professional_id correspondente
      const { data: professional, error: profError } = await supabase
        .from('professionals')
        .select('id')
        .eq('user_id', limit.user_id)
        .single();

      if (profError || !professional) {
        continue;
      }

      const professionalId = professional.id;
      
      // Contar apenas agendamentos REAIS no período
      const realAppointmentsInPeriod = realAppointments.filter(apt => 
        apt.professional_id === professionalId &&
        apt.created_at >= limit.current_period_start &&
        apt.created_at < limit.current_period_end
      );

      const realCount = realAppointmentsInPeriod.length;
      const recordedCount = limit.appointments_used || 0;
      const syncStatus = realCount === recordedCount ? '✅ SINCRONIZADO' : '❌ DESSINCRONIZADO';

      if (realCount > 0 || recordedCount > 0) {
        console.log(`👤 User: ${limit.user_id.substring(0, 8)}...`);
        console.log(`   🔗 Professional: ${professionalId.substring(0, 8)}...`);
        console.log(`   📅 Período: ${limit.current_period_start.split('T')[0]} - ${limit.current_period_end.split('T')[0]}`);
        console.log(`   📊 Real vs Registrado: ${realCount} vs ${recordedCount} ${syncStatus}`);
        
        if (realAppointmentsInPeriod.length > 0) {
          console.log(`   📋 Agendamentos reais no período:`);
          realAppointmentsInPeriod.slice(0, 3).forEach((apt, index) => {
            console.log(`     ${index + 1}. ${apt.client_name} - ${apt.client_phone} - ${apt.appointment_date}`);
          });
        }
        console.log('');
      }
    }

    // 5. Estatísticas dos agendamentos reais
    console.log('4️⃣ Estatísticas dos agendamentos REAIS...');
    
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentRealAppointments = realAppointments.filter(apt => 
      new Date(apt.created_at) >= thirtyDaysAgo
    );

    console.log(`📊 Agendamentos REAIS nos últimos 30 dias: ${recentRealAppointments.length}`);

    // Status dos agendamentos reais
    const statusCounts = {};
    recentRealAppointments.forEach(apt => {
      const status = apt.status || 'null';
      statusCounts[status] = (statusCounts[status] || 0) + 1;
    });

    console.log('📋 Status dos agendamentos REAIS:');
    Object.entries(statusCounts).forEach(([status, count]) => {
      const percentage = ((count / recentRealAppointments.length) * 100).toFixed(1);
      console.log(`   - ${status}: ${count} (${percentage}%)`);
    });

    console.log('\n📋 RESUMO PARA SINCRONIZAÇÃO (APENAS DADOS REAIS):');
    console.log('═'.repeat(60));
    console.log(`🎯 TOTAL DE AGENDAMENTOS REAIS: ${realAppointments.length}`);
    console.log(`📊 AGENDAMENTOS REAIS (últimos 30 dias): ${recentRealAppointments.length}`);
    console.log(`👥 PROFISSIONAIS COM AGENDAMENTOS REAIS: ${Object.keys(realByProfessional).length}`);
    
    console.log('\n💡 CRITÉRIOS PARA AGENDAMENTOS REAIS:');
    console.log('1. Nome do cliente não é genérico (Cliente 1, teste, etc.)');
    console.log('2. Telefone válido (>= 10 dígitos, não sequencial)');
    console.log('3. Data de agendamento dentro de 1 ano (passado/futuro)');
    console.log('4. Excluir nomes como "Jose das Coves" (comum em testes)');

    console.log('\n🔧 QUERY SUGERIDA PARA AGENDAMENTOS REAIS:');
    console.log(`
SELECT COUNT(*) as appointments_used
FROM appointments 
WHERE professional_id = $1 
  AND created_at >= $2 
  AND created_at < $3
  AND client_name NOT ILIKE '%teste%'
  AND client_name NOT ILIKE '%test%'
  AND client_name NOT ILIKE 'cliente %'
  AND client_name != 'Jose das Coves'
  AND LENGTH(client_phone) >= 10
  AND client_phone NOT LIKE '%123456789%'
  AND client_phone NOT LIKE '%000000000%'
  AND appointment_date >= CURRENT_DATE - INTERVAL '1 year'
  AND appointment_date <= CURRENT_DATE + INTERVAL '1 year';
    `);

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

analyzeRealAppointmentsOnly();