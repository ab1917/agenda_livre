#!/usr/bin/env node

/**
 * Script para remover agendamentos de teste após validação
 */

import pg from 'pg';
import dotenv from 'dotenv';
import readline from 'readline';

const { Client } = pg;
dotenv.config();

const client = new Client({
  connectionString: process.env.DATABASE_URL,
});

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

async function cleanupTestAppointments() {
  try {
    await client.connect();
    console.log('✅ Conectado ao banco de dados\n');

    // 1. Listar agendamentos de teste
    console.log('═══════════════════════════════════════════════════════════');
    console.log('📅 AGENDAMENTOS DE TESTE A SEREM REMOVIDOS');
    console.log('═══════════════════════════════════════════════════════════\n');
    
    const listQuery = `
      SELECT 
        a.id,
        a.client_name,
        a.appointment_date,
        a.appointment_time,
        p.name as professional_name,
        COALESCE(p.plan, 'free') as plan
      FROM appointments a
      JOIN professionals p ON p.id = a.professional_id
      WHERE a.client_name LIKE 'Cliente Teste%'
      ORDER BY a.appointment_date, a.appointment_time;
    `;
    
    const listResult = await client.query(listQuery);
    
    if (listResult.rows.length === 0) {
      console.log('✅ Nenhum agendamento de teste encontrado');
      console.log('   Sistema já está limpo!\n');
      await client.end();
      rl.close();
      return;
    }

    console.log(`Total: ${listResult.rows.length} agendamentos\n`);
    
    listResult.rows.forEach((apt, index) => {
      console.log(`${index + 1}. ${apt.professional_name} (${apt.plan.toUpperCase()})`);
      console.log(`   Cliente: ${apt.client_name}`);
      console.log(`   Data/Hora: ${apt.appointment_date.toISOString().split('T')[0]} às ${apt.appointment_time}`);
      console.log(`   ID: ${apt.id}`);
      console.log('');
    });

    // 2. Confirmar remoção
    console.log('═══════════════════════════════════════════════════════════');
    console.log('⚠️  ATENÇÃO: Esta ação não pode ser desfeita!');
    console.log('═══════════════════════════════════════════════════════════\n');
    
    const answer = await question('Deseja remover estes agendamentos? (sim/não): ');
    
    if (answer.toLowerCase() !== 'sim') {
      console.log('\n❌ Operação cancelada pelo usuário');
      await client.end();
      rl.close();
      return;
    }

    // 3. Remover agendamentos
    console.log('\n🗑️  Removendo agendamentos de teste...\n');
    
    const deleteQuery = `
      DELETE FROM appointments 
      WHERE client_name LIKE 'Cliente Teste%'
      RETURNING id, client_name;
    `;
    
    const deleteResult = await client.query(deleteQuery);
    
    console.log(`✅ ${deleteResult.rows.length} agendamentos removidos com sucesso!\n`);
    
    deleteResult.rows.forEach((apt, index) => {
      console.log(`${index + 1}. ${apt.client_name} (ID: ${apt.id})`);
    });
    console.log('');

    // 4. Verificar limpeza
    console.log('═══════════════════════════════════════════════════════════');
    console.log('✅ LIMPEZA CONCLUÍDA');
    console.log('═══════════════════════════════════════════════════════════\n');
    
    const verifyQuery = `
      SELECT COUNT(*) as count
      FROM appointments
      WHERE client_name LIKE 'Cliente Teste%';
    `;
    
    const verifyResult = await client.query(verifyQuery);
    const remaining = verifyResult.rows[0].count;
    
    if (remaining === '0') {
      console.log('✅ Sistema limpo! Nenhum agendamento de teste restante.');
    } else {
      console.log(`⚠️  Ainda existem ${remaining} agendamentos de teste no sistema`);
    }
    console.log('');

  } catch (error) {
    console.error('❌ Erro ao remover agendamentos:', error.message);
    console.error(error);
    process.exit(1);
  } finally {
    await client.end();
    rl.close();
  }
}

cleanupTestAppointments();
