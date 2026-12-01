import pg from 'pg';
import dotenv from 'dotenv';
import { readFileSync } from 'fs';
dotenv.config();

const { Client } = pg;
const client = new Client({ connectionString: process.env.DIRECT_URL });

async function apply() {
  await client.connect();
  const sql = readFileSync('./migrations/005_update_public_professionals_view.sql', 'utf8');
  await client.query(sql);
  console.log('✅ View public_professionals atualizada com sucesso');
  await client.end();
}

apply().catch(console.error);
