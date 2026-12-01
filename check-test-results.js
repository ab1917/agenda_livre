#!/usr/bin/env node

/**
 * Script para verificar os resultados dos testes de lembretes por plano
 * Mostra agendamentos de teste e logs de automação
 */

import pg from 'pg';
import dotenv from 'dotenv';

const { Client } = pg;
dotenv.config();

const client = new Client({
  connectionString: process.env.DATABASE_URL,
});

async function checkTestResults() {
  try {
    await client.connect();
    console.log('✅ Conectado ao banco de dados\n');

    // 1. Verificar agendamentos de teste criados
    console.log('═══════════════════════════════════════════════════════════');
    console.log('📅 AGENDAMENTOS DE TESTE');
    console.log('═══════════════════════════════════════════════════════════\n');
    
    const appointmentsQuery = `
      SELECT 
        a.id,
        a.client_name,
        a.appointment_date,
        a.appointment_time,
        a.status,
        a.confirmation_code,
        p.name as professional_name,
        COALESCE(p.plan, 'free') as plan,
        CASE 
          WHEN COALESCE(p.plan, 'free') = 'free' THEN '❌ Lembrete BLOQUEADO'
          ELSE '✅ Lembrete ENVIADO'
        END as expected_behavior,
        a.created_at
      FROM appointments a
      JOIN professionals p ON p.id = a.professional_id
      WHERE a.client_name LIKE 'Cliente Teste%'
        AND a.appointment_date >= CURRENT_DATE
      ORDER BY a.created_at DESC
      LIMIT 10;
    `;
    
    const appointmentsResult = await client.query(appointmentsQuery);
    
    if (appointmentsResult.rows.length === 0) {
      console.log('⚠️  Nenhum agendamento de teste encontrado\n');
    } else {
      appointmentsResult.rows.forEach((apt, index) => {
        console.log(`${index + 1}. ${apt.professional_name} (${apt.plan.toUpperCase()})`);
        console.log(`   Cliente: ${apt.client_name}`);
        console.log(`   Data/Hora: ${apt.appointment_date.toISOString().split('T')[0]} às ${apt.appointment_time}`);
        console.log(`   Status: ${apt.status}`);
        console.log(`   Código: ${apt.confirmation_code}`);
        console.log(`   Esperado: ${apt.expected_behavior}`);
        console.log(`   Criado em: ${apt.created_at.toLocaleString('pt-BR')}`);
        console.log('');
      });
    }

    // 2. Verificar logs de automação (últimas 24h)
    console.log('═══════════════════════════════════════════════════════════');
    console.log('📨 LOGS DE LEMBRETES (Últimas 24h)');
    console.log('═══════════════════════════════════════════════════════════\n');
    
    const logsQuery = `
      SELECT 
        created_at,
        event_type,
        status,
        event_data->>'plan' as plan,
        event_data->>'professional_name' as professional_name,
        event_data->>'client_name' as client_name,
        event_data->>'hours_before' as hours_before,
        CASE 
          WHEN event_type = 'reminder_sent' THEN '✅ Enviado'
          WHEN event_type = 'reminder_blocked_by_plan' THEN '❌ Bloqueado'
          ELSE event_type
        END as resultado
      FROM automation_logs
      WHERE event_type IN ('reminder_sent', 'reminder_blocked_by_plan')
        AND created_at > NOW() - INTERVAL '24 hours'
      ORDER BY created_at DESC
      LIMIT 20;
    `;
    
    const logsResult = await client.query(logsQuery);
    
    if (logsResult.rows.length === 0) {
      console.log('⚠️  Nenhum log de lembrete encontrado nas últimas 24h');
      console.log('');
      console.log('Possíveis motivos:');
      console.log('1. Workflow ainda não executou (aguardar até 30min)');
      console.log('2. Agendamentos não estão na janela de tempo (24h, 8h, 2h, 30min antes)');
      console.log('3. Execute o workflow manualmente no n8n para testar imediatamente');
      console.log('');
    } else {
      logsResult.rows.forEach((log, index) => {
        console.log(`${index + 1}. ${log.resultado} - ${log.professional_name || 'N/A'} (${(log.plan || 'N/A').toUpperCase()})`);
        console.log(`   Cliente: ${log.client_name || 'N/A'}`);
        console.log(`   Tipo: ${log.event_type}`);
        console.log(`   Status: ${log.status}`);
        console.log(`   Horas antes: ${log.hours_before || 'N/A'}`);
        console.log(`   Data/Hora: ${log.created_at.toLocaleString('pt-BR')}`);
        console.log('');
      });
    }

    // 3. Estatísticas
    console.log('═══════════════════════════════════════════════════════════');
    console.log('📊 ESTATÍSTICAS (Últimas 24h)');
    console.log('═══════════════════════════════════════════════════════════\n');
    
    const statsQuery = `
      SELECT 
        COUNT(*) FILTER (WHERE event_type = 'reminder_sent') as enviados,
        COUNT(*) FILTER (WHERE event_type = 'reminder_blocked_by_plan') as bloqueados,
        COUNT(*) as total
      FROM automation_logs
      WHERE event_type IN ('reminder_sent', 'reminder_blocked_by_plan')
        AND created_at > NOW() - INTERVAL '24 hours';
    `;
    
    const statsResult = await client.query(statsQuery);
    const stats = statsResult.rows[0];
    
    console.log(`Total de lembretes processados: ${stats.total}`);
    console.log(`✅ Enviados: ${stats.enviados}`);
    console.log(`❌ Bloqueados: ${stats.bloqueados}`);
    
    if (stats.total > 0) {
      const taxaBloqueio = ((stats.bloqueados / stats.total) * 100).toFixed(1);
      console.log(`📈 Taxa de bloqueio: ${taxaBloqueio}%`);
    }
    console.log('');

    // 4. Estatísticas por plano
    console.log('═══════════════════════════════════════════════════════════');
    console.log('📊 ESTATÍSTICAS POR PLANO (Últimas 24h)');
    console.log('═══════════════════════════════════════════════════════════\n');
    
    const planStatsQuery = `
      SELECT 
        event_data->>'plan' as plan,
        event_type,
        COUNT(*) as total
      FROM automation_logs
      WHERE event_type IN ('reminder_sent', 'reminder_blocked_by_plan')
        AND created_at > NOW() - INTERVAL '24 hours'
      GROUP BY event_data->>'plan', event_type
      ORDER BY 
        CASE event_data->>'plan'
          WHEN 'free' THEN 1
          WHEN 'start' THEN 2
          WHEN 'pro' THEN 3
          WHEN 'super_plus' THEN 4
          ELSE 5
        END,
        event_type;
    `;
    
    const planStatsResult = await client.query(planStatsQuery);
    
    if (planStatsResult.rows.length === 0) {
      console.log('⚠️  Nenhuma estatística por plano disponível\n');
    } else {
      planStatsResult.rows.forEach((stat) => {
        const action = stat.event_type === 'reminder_sent' ? '✅ Enviados' : '❌ Bloqueados';
        console.log(`${(stat.plan || 'N/A').toUpperCase()}: ${action} = ${stat.total}`);
      });
      console.log('');
    }

    // 5. Próximos passos
    console.log('═══════════════════════════════════════════════════════════');
    console.log('⏭️  PRÓXIMOS PASSOS');
    console.log('═══════════════════════════════════════════════════════════\n');
    
    if (logsResult.rows.length === 0) {
      console.log('Como ainda não há logs:');
      console.log('');
      console.log('1. Executar workflow manualmente no n8n:');
      console.log('   https://n8n.ab7digital.com.br');
      console.log('   → Abrir "Lembrete de Agendamento"');
      console.log('   → Clicar em "Execute Workflow"');
      console.log('');
      console.log('2. Observar logs em tempo real no n8n');
      console.log('   Procurar por:');
      console.log('   ✅ [PLAN_OK] para START/PRO');
      console.log('   ❌ [PLAN_RESTRICTION] para FREE');
      console.log('');
      console.log('3. Executar este script novamente:');
      console.log('   node check-test-results.js');
      console.log('');
    } else {
      console.log('✅ Sistema funcionando! Logs encontrados.');
      console.log('');
      console.log('Validar:');
      console.log('1. Planos FREE foram bloqueados? ❌');
      console.log('2. Planos START/PRO foram enviados? ✅');
      console.log('3. Logs estão corretos no banco?');
      console.log('');
      console.log('Se tudo estiver OK, o sistema está validado! 🎉');
      console.log('');
    }

  } catch (error) {
    console.error('❌ Erro ao verificar resultados:', error.message);
    console.error(error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

checkTestResults();
