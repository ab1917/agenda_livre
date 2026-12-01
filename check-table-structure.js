#!/usr/bin/env node

import pg from 'pg';
import dotenv from 'dotenv';

const { Client } = pg;
dotenv.config();

const client = new Client({
  connectionString: process.env.DATABASE_URL,
});

async function checkTableStructure() {
  try {
    await client.connect();
    console.log('✅ Conectado ao banco de dados\n');

    const query = `
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'professionals'
      ORDER BY ordinal_position;
    `;
    
    const result = await client.query(query);
    
    console.log('📋 Estrutura da tabela professionals:\n');
    result.rows.forEach((col) => {
      console.log(`- ${col.column_name} (${col.data_type}) ${col.is_nullable === 'NO' ? 'NOT NULL' : 'NULL'}`);
    });
    console.log('');

  } catch (error) {
    console.error('❌ Erro:', error.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

checkTableStructure();
