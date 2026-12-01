import pg from 'pg';
const { Client } = pg;

const client = new Client({
  connectionString: 'postgresql://postgres.dxurcwpunwrzispdckdh:NL76x1NmdfHMpRMT@aws-0-us-west-2.pooler.supabase.com:5432/postgres'
});

async function checkPayment() {
  try {
    await client.connect();
    
    const paymentId = 'fad96652-127d-4664-a6aa-45a34094c704';
    
    console.log('\n=== VERIFICANDO PAYMENT ===');
    const { rows } = await client.query(`
      SELECT 
        id,
        professional_id,
        booking_id,
        provider,
        provider_payment_id,
        amount,
        payment_method,
        status,
        created_at
      FROM payments
      WHERE id = $1
    `, [paymentId]);
    
    if (rows.length === 0) {
      console.log('❌ Payment não encontrado');
      return;
    }
    
    const payment = rows[0];
    console.log('\n📋 Payment:', {
      id: payment.id,
      professional_id: payment.professional_id,
      booking_id: payment.booking_id,
      provider: payment.provider,
      provider_payment_id: payment.provider_payment_id,
      amount: payment.amount,
      payment_method: payment.payment_method,
      status: payment.status,
      created_at: payment.created_at
    });
    
    // Verificar se tem appointment vinculado
    if (payment.booking_id) {
      console.log('\n=== APPOINTMENT VINCULADO ===');
      const { rows: appointments } = await client.query(`
        SELECT 
          id,
          client_name,
          client_phone,
          appointment_date,
          appointment_time,
          status,
          payment_method,
          payment_status,
          confirmation_code
        FROM appointments
        WHERE id = $1
      `, [payment.booking_id]);
      
      if (appointments.length > 0) {
        console.log('✅ Appointment encontrado:', appointments[0]);
      } else {
        console.log('❌ Appointment não encontrado');
      }
    } else {
      console.log('\n⚠️  Payment NÃO está vinculado a nenhum appointment (booking_id = null)');
    }
    
    // Verificar se o PIX foi pago no Mercado Pago
    if (payment.provider_payment_id) {
      console.log('\n=== VERIFICANDO NO MERCADO PAGO ===');
      console.log('Provider Payment ID:', payment.provider_payment_id);
      console.log('Use este ID para verificar no painel do Mercado Pago se o pagamento foi aprovado');
    }
    
  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await client.end();
  }
}

checkPayment();
