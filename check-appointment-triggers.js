import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const { Client } = pg;

async function checkTriggers() {
  const client = new Client({
    connectionString: process.env.DIRECT_URL
  });

  try {
    await client.connect();
    console.log('✅ Conectado ao banco');

    // Verificar triggers na tabela appointments
    const triggers = await client.query(`
      SELECT 
        trigger_name,
        event_manipulation,
        action_statement,
        action_timing
      FROM information_schema.triggers
      WHERE event_object_table = 'appointments'
      ORDER BY trigger_name
    `);

    console.log('\n📋 Triggers na tabela appointments:\n');
    if (triggers.rows.length === 0) {
      console.log('Nenhum trigger encontrado');
    } else {
      triggers.rows.forEach(t => {
        console.log(`\nTrigger: ${t.trigger_name}`);
        console.log(`  Evento: ${t.event_manipulation}`);
        console.log(`  Timing: ${t.action_timing}`);
        console.log(`  Action: ${t.action_statement}`);
      });
    }

    // Verificar se há alguma função que modifica payment_method
    const functions = await client.query(`
      SELECT 
        routine_name,
        routine_definition
      FROM information_schema.routines
      WHERE routine_schema = 'public'
        AND routine_type = 'FUNCTION'
        AND routine_definition ILIKE '%payment_method%'
      ORDER BY routine_name
    `);

    console.log('\n\n📋 Funções que mencionam payment_method:\n');
    if (functions.rows.length === 0) {
      console.log('Nenhuma função encontrada');
    } else {
      functions.rows.forEach(f => {
        console.log(`\nFunção: ${f.routine_name}`);
        console.log(`Definição: ${f.routine_definition?.substring(0, 500)}...`);
      });
    }

  } catch (error) {
    console.error('❌ Erro:', error.message);
  } finally {
    await client.end();
  }
}

checkTriggers();
