#!/usr/bin/env node

import pg from 'pg';
const { Client } = pg;

const DIRECT_URL = 'postgresql://postgres.dxurcwpunwrzispdckdh:NL76x1NmdfHMpRMT@aws-0-us-west-2.pooler.supabase.com:5432/postgres';

async function verify() {
  const client = new Client({ connectionString: DIRECT_URL });
  
  try {
    await client.connect();

    const { rows } = await client.query(`
      SELECT 
        id,
        client_name,
        status,
        payment_method,
        payment_status,
        confirmation_code,
        created_at
      FROM appointments
      ORDER BY created_at DESC
      LIMIT 1
    `);

    if (rows.length === 0) {
      console.log('❌ Nenhum appointment encontrado\n');
      return;
    }

    const apt = rows[0];
    console.log('📋 Último appointment criado:\n');
    console.log(`ID: ${apt.id}`);
    console.log(`Cliente: ${apt.client_name}`);
    console.log(`Status: ${apt.status}`);
    console.log(`Payment Method: ${apt.payment_method || 'NULL'}`);
    console.log(`Payment Status: ${apt.payment_status || 'NULL'}`);
    console.log(`Confirmation Code: ${apt.confirmation_code || 'NULL'}`);
    console.log(`Criado em: ${apt.created_at}`);
    console.log('');

    if (apt.status === 'confirmed') {
      console.log('✅ Status está correto (confirmed)\n');
    } else {
      console.log(`⚠️  Status está como "${apt.status}" mas deveria ser "confirmed"\n`);
    }

  } catch (error) {
    console.error('❌ Erro:', error.message);
  } finally {
    await client.end();
  }
}

verify();
