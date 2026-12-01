import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const { Client } = pg;

const client = new Client({
  connectionString: process.env.DIRECT_URL,
});

async function checkPaymentStatus() {
  try {
    await client.connect();
    console.log('✅ Conectado ao banco de dados\n');

    const paymentId = '75594932-7262-4a35-bc83-ebbdc49e3e4a';

    // Primeiro, verificar estrutura da tabela
    const structureResult = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'payments'
      ORDER BY ordinal_position
    `);
    
    console.log('📋 Estrutura da tabela payments:');
    structureResult.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type}`);
    });
    console.log('');

    // Buscar payment
    const paymentResult = await client.query(`
      SELECT *
      FROM payments
      WHERE id = $1
    `, [paymentId]);

    if (paymentResult.rows.length === 0) {
      console.log('❌ Payment não encontrado');
      return;
    }

    const payment = paymentResult.rows[0];
    console.log('💳 Payment:');
    console.log(JSON.stringify(payment, null, 2));
    console.log('');

    // Buscar appointments relacionados
    const appointmentResult = await client.query(`
      SELECT 
        id,
        professional_id,
        service_id,
        client_name,
        client_phone,
        appointment_date,
        appointment_time,
        status,
        payment_status,
        payment_id,
        created_at
      FROM appointments
      WHERE payment_id = $1
    `, [paymentId]);

    if (appointmentResult.rows.length > 0) {
      console.log('📅 Appointments vinculados:');
      appointmentResult.rows.forEach(appt => {
        console.log(JSON.stringify(appt, null, 2));
      });
    } else {
      console.log('⚠️ Nenhum appointment vinculado a este payment');
    }

    console.log('');
    console.log('🔍 Análise:');
    console.log(`Status do payment: ${payment.status}`);
    console.log(`Provider payment ID: ${payment.provider_payment_id || 'não definido'}`);
    console.log(`Método: ${payment.payment_method}`);
    console.log(`Provider: ${payment.provider}`);
    
    if (payment.status === 'pending') {
      console.log('');
      console.log('⚠️ PROBLEMA: Payment está pendente há muito tempo');
      console.log('Possíveis causas:');
      console.log('1. Webhook do Mercado Pago não foi recebido');
      console.log('2. Webhook falhou ao processar');
      console.log('3. Cliente não completou o pagamento');
      console.log('');
      console.log('Solução: Verificar logs do webhook ou atualizar manualmente');
    }

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await client.end();
  }
}

checkPaymentStatus();
