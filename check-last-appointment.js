import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const { Client } = pg;

async function checkLastAppointment() {
  const client = new Client({
    connectionString: process.env.DIRECT_URL
  });

  try {
    await client.connect();
    console.log('✅ Conectado ao banco');

    // Buscar os últimos 3 appointments criados hoje
    const result = await client.query(`
      SELECT 
        id,
        client_name,
        client_phone,
        appointment_date,
        appointment_time,
        status,
        payment_method,
        payment_status,
        confirmation_code,
        created_at
      FROM appointments
      WHERE created_at > NOW() - INTERVAL '2 hours'
      ORDER BY created_at DESC
      LIMIT 3
    `);

    console.log('\n📋 Últimos 3 appointments criados nas últimas 2 horas:\n');
    result.rows.forEach((row, i) => {
      console.log(`\n${i + 1}. Appointment ID: ${row.id}`);
      console.log(`   Cliente: ${row.client_name}`);
      console.log(`   Telefone: ${row.client_phone}`);
      console.log(`   Data/Hora: ${row.appointment_date} às ${row.appointment_time}`);
      console.log(`   Status: ${row.status}`);
      console.log(`   Payment Method: ${row.payment_method || 'NULL'}`);
      console.log(`   Payment Status: ${row.payment_status || 'NULL'}`);
      console.log(`   Confirmation Code: ${row.confirmation_code || 'NULL'}`);
      console.log(`   Criado em: ${row.created_at}`);
    });

  } catch (error) {
    console.error('❌ Erro:', error.message);
  } finally {
    await client.end();
  }
}

checkLastAppointment();
