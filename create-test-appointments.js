#!/usr/bin/env node

/**
 * Script para criar agendamentos de teste para validação do sistema de lembretes por plano
 * 
 * Cria 3 agendamentos:
 * 1. Profissional FREE (Tassiane) - Lembrete deve ser BLOQUEADO
 * 2. Profissional START (SafertyBr79) - Lembrete deve ser ENVIADO
 * 3. Profissional PRO (Alanna) - Lembrete deve ser ENVIADO
 */

import pg from 'pg';
import dotenv from 'dotenv';

const { Client } = pg;
dotenv.config();

const client = new Client({
  connectionString: process.env.DATABASE_URL,
});

async function createTestAppointments() {
  try {
    await client.connect();
    console.log('✅ Conectado ao banco de dados\n');

    // 1. Buscar profissionais por plano
    console.log('📋 Buscando profissionais...\n');
    
    const professionalsQuery = `
      SELECT id, name, phone, COALESCE(plan, 'free') as plan
      FROM professionals
      WHERE COALESCE(plan, 'free') IN ('free', 'start', 'pro')
      ORDER BY 
        CASE COALESCE(plan, 'free')
          WHEN 'free' THEN 1
          WHEN 'start' THEN 2
          WHEN 'pro' THEN 3
        END
      LIMIT 3;
    `;
    
    const professionalsResult = await client.query(professionalsQuery);
    
    if (professionalsResult.rows.length < 3) {
      console.log('⚠️  Aviso: Menos de 3 profissionais encontrados');
      console.log(`   Encontrados: ${professionalsResult.rows.length}`);
    }

    console.log('Profissionais encontrados:');
    professionalsResult.rows.forEach((prof, index) => {
      console.log(`${index + 1}. ${prof.name} (${prof.phone || 'sem telefone'}) - Plano: ${prof.plan.toUpperCase()}`);
    });
    console.log('');

    // 2. Criar agendamentos de teste
    console.log('📅 Criando agendamentos de teste...\n');
    
    const appointmentDate = new Date();
    appointmentDate.setDate(appointmentDate.getDate() + 1); // Amanhã
    const dateStr = appointmentDate.toISOString().split('T')[0];
    
    const appointments = [];
    
    for (let i = 0; i < professionalsResult.rows.length; i++) {
      const prof = professionalsResult.rows[i];
      const time = `${10 + i}:00:00`; // 10h, 11h, 12h
      
      const insertQuery = `
        INSERT INTO appointments (
          professional_id,
          client_name,
          client_phone,
          client_email,
          appointment_date,
          appointment_time,
          status,
          confirmation_code,
          created_at
        ) VALUES (
          $1,
          $2,
          $3,
          $4,
          $5,
          $6,
          'confirmed',
          $7,
          NOW()
        )
        RETURNING id, confirmation_code;
      `;
      
      const confirmationCode = 'TEST' + Math.floor(Math.random() * 10000);
      
      const values = [
        prof.id,
        `Cliente Teste ${prof.plan.toUpperCase()}`,
        '79999999999',
        `teste.${prof.plan}@agendalivre.com`,
        dateStr,
        time,
        confirmationCode
      ];
      
      const result = await client.query(insertQuery, values);
      
      appointments.push({
        id: result.rows[0].id,
        professional: prof.name,
        plan: prof.plan,
        client: `Cliente Teste ${prof.plan.toUpperCase()}`,
        date: dateStr,
        time: time,
        confirmation_code: result.rows[0].confirmation_code,
        expected_behavior: prof.plan === 'free' ? '❌ BLOQUEADO' : '✅ ENVIADO'
      });
      
      console.log(`✅ Agendamento criado:`);
      console.log(`   ID: ${result.rows[0].id}`);
      console.log(`   Profissional: ${prof.name} (${prof.plan.toUpperCase()})`);
      console.log(`   Cliente: Cliente Teste ${prof.plan.toUpperCase()}`);
      console.log(`   Data/Hora: ${dateStr} às ${time}`);
      console.log(`   Código: ${result.rows[0].confirmation_code}`);
      console.log(`   Comportamento esperado: ${prof.plan === 'free' ? '❌ Lembrete BLOQUEADO' : '✅ Lembrete ENVIADO'}`);
      console.log('');
    }

    // 3. Resumo
    console.log('═══════════════════════════════════════════════════════════');
    console.log('📊 RESUMO DOS AGENDAMENTOS DE TESTE');
    console.log('═══════════════════════════════════════════════════════════\n');
    
    appointments.forEach((apt, index) => {
      console.log(`${index + 1}. ${apt.professional} (${apt.plan.toUpperCase()})`);
      console.log(`   Cliente: ${apt.client}`);
      console.log(`   Data/Hora: ${apt.date} às ${apt.time}`);
      console.log(`   Código: ${apt.confirmation_code}`);
      console.log(`   Esperado: ${apt.expected_behavior}`);
      console.log('');
    });

    console.log('═══════════════════════════════════════════════════════════');
    console.log('⏭️  PRÓXIMOS PASSOS');
    console.log('═══════════════════════════════════════════════════════════\n');
    console.log('1. Aguardar próxima execução do workflow (máx 30min)');
    console.log('   OU executar manualmente no n8n');
    console.log('');
    console.log('2. Verificar logs no n8n:');
    console.log('   https://n8n.ab7digital.com.br');
    console.log('   → Executions → "Lembrete de Agendamento"');
    console.log('');
    console.log('3. Procurar por:');
    console.log('   ✅ [PLAN_OK] para START/PRO');
    console.log('   ❌ [PLAN_RESTRICTION] para FREE');
    console.log('');
    console.log('4. Verificar automation_logs no banco:');
    console.log('   node check-test-results.js');
    console.log('');
    console.log('═══════════════════════════════════════════════════════════\n');

  } catch (error) {
    console.error('❌ Erro ao criar agendamentos:', error.message);
    console.error(error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

createTestAppointments();
