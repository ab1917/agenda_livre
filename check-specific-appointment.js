import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const { Client } = pg;

async function checkAppointment() {
  const client = new Client({
    connectionString: process.env.DIRECT_URL
  });

  try {
    await client.connect();
    console.log('✅ Conectado ao banco');

    const appointmentId = 'ef782bdf-9b71-40c8-90cb-9dc086a59418';

    const result = await client.query(`
      SELECT 
        id,
        client_name,
        appointment_date,
        appointment_time,
        status,
        payment_method,
        payment_status,
        confirmation_code,
        created_at
      FROM appointments
      WHERE id = $1
    `, [appointmentId]);

    if (result.rows.length === 0) {
      console.log('❌ Appointment não encontrado');
    } else {
      const apt = result.rows[0];
      console.log('\n📋 Appointment:', appointmentId);
      console.log(`   Cliente: ${apt.client_name}`);
      console.log(`   Data/Hora: ${apt.appointment_date} às ${apt.appointment_time}`);
      console.log(`   Status: ${apt.status}`);
      console.log(`   Payment Method: ${apt.payment_method}`);
      console.log(`   Payment Status: ${apt.payment_status}`);
      console.log(`   Confirmation Code: ${apt.confirmation_code || 'NULL'}`);
      console.log(`   Criado em: ${apt.created_at}`);
    }

  } catch (error) {
    console.error('❌ Erro:', error.message);
  } finally {
    await client.end();
  }
}

checkAppointment();
