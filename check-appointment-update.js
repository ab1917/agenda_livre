#!/usr/bin/env node

/**
 * Script para verificar se o update do appointment está funcionando
 */

import pg from 'pg';
const { Client } = pg;

const DIRECT_URL = 'postgresql://postgres.dxurcwpunwrzispdckdh:NL76x1NmdfHMpRMT@aws-0-us-west-2.pooler.supabase.com:5432/postgres';

async function checkAndFixAppointment() {
  const client = new Client({ connectionString: DIRECT_URL });
  
  try {
    await client.connect();
    console.log('✅ Conectado ao banco de dados\n');

    // Buscar o último appointment com payment_method = 'cash'
    const { rows } = await client.query(`
      SELECT 
        id,
        client_name,
        payment_method,
        payment_status,
        status,
        confirmation_code
      FROM appointments
      WHERE payment_method = 'cash'
      ORDER BY created_at DESC
      LIMIT 1
    `);

    if (rows.length === 0) {
      console.log('❌ Nenhum appointment com payment_method = "cash" encontrado\n');
      return;
    }

    const apt = rows[0];
    console.log('📋 Último appointment com pagamento "cash":\n');
    console.log(`ID: ${apt.id}`);
    console.log(`Cliente: ${apt.client_name}`);
    console.log(`Status: ${apt.status}`);
    console.log(`Payment Status: ${apt.payment_status}`);
    console.log(`Confirmation Code: ${apt.confirmation_code}`);
    console.log('');

    if (apt.status !== 'confirmed') {
      console.log('⚠️  Status deveria ser "confirmed" mas está como "' + apt.status + '"');
      console.log('🔧 Corrigindo...\n');
      
      await client.query(`
        UPDATE appointments
        SET status = 'confirmed'
        WHERE id = $1
      `, [apt.id]);
      
      console.log('✅ Status atualizado para "confirmed"\n');
    } else {
      console.log('✅ Status já está correto ("confirmed")\n');
    }

  } catch (error) {
    console.error('❌ Erro:', error.message);
  } finally {
    await client.end();
  }
}

checkAndFixAppointment();
