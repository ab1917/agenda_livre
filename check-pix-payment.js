#!/usr/bin/env node

import pg from 'pg';
const { Client } = pg;

const DIRECT_URL = 'postgresql://postgres.dxurcwpunwrzispdckdh:NL76x1NmdfHMpRMT@aws-0-us-west-2.pooler.supabase.com:5432/postgres';

async function checkPixPayment() {
  const client = new Client({ connectionString: DIRECT_URL });
  
  try {
    await client.connect();
    console.log('✅ Conectado ao banco de dados\n');

    // Buscar o payment ID mencionado no log
    const paymentId = '6b5f07e5-4582-4586-85ef-bcf60c347aa6';
    
    const { rows: payments } = await client.query(`
      SELECT 
        p.id,
        p.booking_id,
        p.amount,
        p.status,
        p.payment_method,
        p.provider,
        p.provider_payment_id,
        p.created_at,
        a.id as appointment_id,
        a.client_name,
        a.status as appointment_status,
        a.payment_status as appointment_payment_status
      FROM payments p
      LEFT JOIN appointments a ON p.booking_id = a.id
      WHERE p.id = $1
    `, [paymentId]);

    if (payments.length === 0) {
      console.log('❌ Payment não encontrado\n');
      return;
    }

    const payment = payments[0];
    console.log('📋 Payment PIX:\n');
    console.log(`ID: ${payment.id}`);
    console.log(`Booking ID: ${payment.booking_id || 'NULL'}`);
    console.log(`Amount: R$ ${payment.amount}`);
    console.log(`Status: ${payment.status}`);
    console.log(`Payment Method: ${payment.payment_method}`);
    console.log(`Provider: ${payment.provider}`);
    console.log(`Provider Payment ID: ${payment.provider_payment_id || 'NULL'}`);
    console.log(`Criado em: ${payment.created_at}`);
    console.log('');

    if (payment.appointment_id) {
      console.log('📅 Appointment vinculado:');
      console.log(`ID: ${payment.appointment_id}`);
      console.log(`Cliente: ${payment.client_name}`);
      console.log(`Status: ${payment.appointment_status}`);
      console.log(`Payment Status: ${payment.appointment_payment_status}`);
      console.log('');
    } else {
      console.log('⚠️  Payment NÃO está vinculado a nenhum appointment (booking_id é NULL)\n');
    }

    // Buscar appointments recentes sem booking_id vinculado
    const { rows: recentAppointments } = await client.query(`
      SELECT 
        id,
        client_name,
        appointment_date,
        appointment_time,
        status,
        payment_method,
        created_at
      FROM appointments
      WHERE created_at >= NOW() - INTERVAL '30 minutes'
      ORDER BY created_at DESC
      LIMIT 5
    `);

    console.log('📋 Appointments recentes (últimos 30 min):\n');
    recentAppointments.forEach((apt, idx) => {
      console.log(`${idx + 1}. ${apt.client_name}`);
      console.log(`   ID: ${apt.id}`);
      console.log(`   Data/Hora: ${apt.appointment_date} ${apt.appointment_time}`);
      console.log(`   Status: ${apt.status}`);
      console.log(`   Payment Method: ${apt.payment_method || 'NULL'}`);
      console.log(`   Criado: ${apt.created_at}`);
      console.log('');
    });

  } catch (error) {
    console.error('❌ Erro:', error.message);
  } finally {
    await client.end();
  }
}

checkPixPayment();
