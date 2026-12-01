#!/usr/bin/env node

import pg from 'pg';
import { readFileSync } from 'fs';
const { Client } = pg;

const DIRECT_URL = 'postgresql://postgres.dxurcwpunwrzispdckdh:NL76x1NmdfHMpRMT@aws-0-us-west-2.pooler.supabase.com:5432/postgres';

async function applyPolicy() {
  const client = new Client({ connectionString: DIRECT_URL });
  
  try {
    await client.connect();
    console.log('✅ Conectado ao banco de dados\n');

    // Verificar se a política já existe
    const { rows: existing } = await client.query(`
      SELECT policyname
      FROM pg_policies
      WHERE tablename = 'appointments'
      AND policyname = 'public_update_recent_appointments'
    `);

    if (existing.length > 0) {
      console.log('⚠️  Política já existe. Removendo para recriar...\n');
      await client.query(`DROP POLICY IF EXISTS "public_update_recent_appointments" ON appointments`);
    }

    // Aplicar a nova política
    console.log('🔧 Aplicando política RLS...\n');
    const sql = readFileSync('add-public-update-appointments-policy.sql', 'utf8');
    await client.query(sql);

    console.log('✅ Política RLS aplicada com sucesso!\n');

    // Verificar
    const { rows: policies } = await client.query(`
      SELECT 
        policyname,
        cmd,
        roles,
        qual
      FROM pg_policies
      WHERE tablename = 'appointments'
      AND policyname = 'public_update_recent_appointments'
    `);

    console.log('📋 Política criada:');
    console.log(policies[0]);
    console.log('');

  } catch (error) {
    console.error('❌ Erro:', error.message);
    console.error(error);
  } finally {
    await client.end();
  }
}

applyPolicy();
