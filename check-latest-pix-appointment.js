import pg from 'pg';
const { Client } = pg;

const client = new Client({
  connectionString: 'postgresql://postgres.dxurcwpunwrzispdckdh:NL76x1NmdfHMpRMT@aws-0-us-west-2.pooler.supabase.com:5432/postgres'
});

async function checkLatest() {
  try {
    await client.connect();
    
    console.log('\n=== ÚLTIMOS APPOINTMENTS PIX ===');
    const { rows: appointments } = await client.query(`
      SELECT 
        a.id,
        a.client_name,
        a.client_phone,
        a.appointment_date,
        a.appointment_time,
        a.status,
        a.payment_method,
        a.payment_status,
        a.confirmation_code,
        a.created_at
      FROM appointments a
      WHERE a.payment_method = 'pix'
      ORDER BY a.created_at DESC
      LIMIT 5
    `);
    
    if (appointments.length === 0) {
      console.log('❌ Nenhum appointment PIX encontrado');
    } else {
      appointments.forEach((apt, i) => {
        console.log(`\n${i + 1}. Appointment:`, {
          id: apt.id,
          client_name: apt.client_name,
          client_phone: apt.client_phone,
          appointment_date: apt.appointment_date,
          appointment_time: apt.appointment_time,
          status: apt.status,
          payment_method: apt.payment_method,
          payment_status: apt.payment_status,
          confirmation_code: apt.confirmation_code,
          created_at: apt.created_at
        });
      });
    }
    
    console.log('\n=== ÚLTIMOS PAYMENTS PIX ===');
    const { rows: payments } = await client.query(`
      SELECT 
        p.id,
        p.booking_id,
        p.provider_payment_id,
        p.amount,
        p.status,
        p.created_at
      FROM payments p
      WHERE p.payment_method = 'pix'
      ORDER BY p.created_at DESC
      LIMIT 5
    `);
    
    if (payments.length === 0) {
      console.log('❌ Nenhum payment PIX encontrado');
    } else {
      payments.forEach((pay, i) => {
        console.log(`\n${i + 1}. Payment:`, {
          id: pay.id,
          booking_id: pay.booking_id,
          provider_payment_id: pay.provider_payment_id,
          amount: pay.amount,
          status: pay.status,
          created_at: pay.created_at
        });
      });
    }
    
  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await client.end();
  }
}

checkLatest();
