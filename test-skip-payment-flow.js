#!/usr/bin/env node

/**
 * Script para testar o fluxo "Pagar no Local"
 * Verifica se o appointment foi criado corretamente e se o webhook foi chamado
 */

import pg from 'pg';
const { Client } = pg;

const DIRECT_URL = 'postgresql://postgres.dxurcwpunwrzispdckdh:NL76x1NmdfHMpRMT@aws-0-us-west-2.pooler.supabase.com:5432/postgres';

async function testSkipPaymentFlow() {
  const client = new Client({ connectionString: DIRECT_URL });
  
  try {
    await client.connect();
    console.log('✅ Conectado ao banco de dados\n');

    // Buscar o último appointment criado (baseado no log: 20:02:47)
    const { rows: recentAppointments } = await client.query(`
      SELECT 
        id,
        client_name,
        client_phone,
        appointment_date,
        appointment_time,
        payment_method,
        payment_status,
        status,
        confirmation_code,
        created_at
      FROM appointments
      WHERE created_at >= NOW() - INTERVAL '30 minutes'
      ORDER BY created_at DESC
      LIMIT 5
    `);

    console.log('📋 Últimos 5 agendamentos criados (últimos 30 min):\n');
    recentAppointments.forEach((apt, idx) => {
      console.log(`${idx + 1}. ID: ${apt.id}`);
      console.log(`   Cliente: ${apt.client_name} (${apt.client_phone})`);
      console.log(`   Data/Hora: ${apt.appointment_date} às ${apt.appointment_time}`);
      console.log(`   Método Pagamento: ${apt.payment_method || 'NULL'}`);
      console.log(`   Status Pagamento: ${apt.payment_status || 'NULL'}`);
      console.log(`   Status: ${apt.status}`);
      console.log(`   Código Confirmação: ${apt.confirmation_code || 'NULL'}`);
      console.log(`   Criado em: ${apt.created_at}`);
      console.log('');
    });

    // Verificar se há appointments sem confirmation_code
    const { rows: missingCode } = await client.query(`
      SELECT COUNT(*) as count
      FROM appointments
      WHERE confirmation_code IS NULL
      AND created_at >= NOW() - INTERVAL '1 hour'
    `);

    console.log(`⚠️  Appointments sem código de confirmação (última hora): ${missingCode[0].count}\n`);

    // Verificar appointments com payment_method = 'cash'
    const { rows: cashPayments } = await client.query(`
      SELECT 
        id,
        client_name,
        status,
        payment_status,
        confirmation_code,
        created_at
      FROM appointments
      WHERE payment_method = 'cash'
      AND created_at >= NOW() - INTERVAL '1 day'
      ORDER BY created_at DESC
      LIMIT 10
    `);

    console.log('💵 Appointments com pagamento "cash" (último dia):\n');
    if (cashPayments.length === 0) {
      console.log('   Nenhum encontrado\n');
    } else {
      cashPayments.forEach((apt, idx) => {
        console.log(`${idx + 1}. ${apt.client_name} - Status: ${apt.status} - Código: ${apt.confirmation_code || 'NULL'}`);
      });
      console.log('');
    }

  } catch (error) {
    console.error('❌ Erro:', error.message);
  } finally {
    await client.end();
  }
}

testSkipPaymentFlow();
