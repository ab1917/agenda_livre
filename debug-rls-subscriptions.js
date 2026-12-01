import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Client } = pg;
const client = new Client({ connectionString: process.env.DIRECT_URL });

const USER_ID = '612985af-b040-4c72-8d78-ccbe038973b1';

async function debug() {
  await client.connect();

  console.log('=== Verificando RLS nas tabelas críticas ===\n');

  // 1. Verificar políticas RLS em subscriptions
  const { rows: rlsSubs } = await client.query(`
    SELECT policyname, cmd, qual, with_check
    FROM pg_policies
    WHERE tablename = 'subscriptions'
    ORDER BY policyname
  `);
  console.log('Políticas RLS em subscriptions:');
  rlsSubs.forEach(p => console.log(`  [${p.cmd}] ${p.policyname}: ${p.qual}`));

  // 2. Verificar políticas RLS em plans
  const { rows: rlsPlans } = await client.query(`
    SELECT policyname, cmd, qual
    FROM pg_policies
    WHERE tablename = 'plans'
    ORDER BY policyname
  `);
  console.log('\nPolíticas RLS em plans:');
  rlsPlans.forEach(p => console.log(`  [${p.cmd}] ${p.policyname}: ${p.qual}`));

  // 3. Verificar se RLS está habilitado
  const { rows: rlsEnabled } = await client.query(`
    SELECT tablename, rowsecurity
    FROM pg_tables
    WHERE tablename IN ('subscriptions', 'plans', 'plan_limits', 'professionals')
    ORDER BY tablename
  `);
  console.log('\nRLS habilitado:');
  rlsEnabled.forEach(t => console.log(`  ${t.tablename}: ${t.rowsecurity ? 'SIM' : 'NÃO'}`));

  await client.end();
}

debug().catch(console.error);
