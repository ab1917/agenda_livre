import pg from 'pg';
const { Client } = pg;

const client = new Client({
  connectionString: 'postgresql://postgres.dxurcwpunwrzispdckdh:NL76x1NmdfHMpRMT@aws-0-us-west-2.pooler.supabase.com:5432/postgres'
});

async function linkPayment() {
  try {
    await client.connect();
    
    const paymentId = 'fad96652-127d-4664-a6aa-45a34094c704';
    const appointmentId = 'adc67b4f-993c-438c-b1cc-5699af132ade';
    
    console.log('\n=== VINCULANDO PAYMENT AO APPOINTMENT ===');
    console.log('Payment ID:', paymentId);
    console.log('Appointment ID:', appointmentId);
    
    const { rowCount } = await client.query(`
      UPDATE payments
      SET booking_id = $1
      WHERE id = $2
    `, [appointmentId, paymentId]);
    
    if (rowCount > 0) {
      console.log('\n✅ Payment vinculado com sucesso!');
      
      // Verificar
      const { rows } = await client.query(`
        SELECT id, booking_id, status
        FROM payments
        WHERE id = $1
      `, [paymentId]);
      
      console.log('\nPayment atualizado:', rows[0]);
    } else {
      console.log('\n❌ Nenhum payment foi atualizado');
    }
    
  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await client.end();
  }
}

linkPayment();
