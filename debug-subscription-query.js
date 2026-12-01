import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Client } = pg;
const client = new Client({ connectionString: process.env.DIRECT_URL });

const USER_ID = '612985af-b040-4c72-8d78-ccbe038973b1';

async function debug() {
  await client.connect();

  console.log('=== Verificando subscriptions para comercial@safetybr79.com.br ===\n');

  // 1. Verificar subscriptions
  const { rows: subs } = await client.query(`
    SELECT s.id, s.plan_id, s.status, s.current_period_end, s.cancel_at_period_end,
           p.code as plan_code, p.name as plan_name, p.price
    FROM subscriptions s
    LEFT JOIN plans p ON p.id = s.plan_id
    WHERE s.user_id = $1
    ORDER BY s.created_at DESC
  `, [USER_ID]);

  console.log('Subscriptions encontradas:', subs.length);
  subs.forEach(s => {
    console.log(`  - id: ${s.id}`);
    console.log(`    status: ${s.status}`);
    console.log(`    plan_code: ${s.plan_code}`);
    console.log(`    plan_name: ${s.plan_name}`);
    console.log(`    current_period_end: ${s.current_period_end}`);
    console.log(`    cancel_at_period_end: ${s.cancel_at_period_end}`);
    console.log('');
  });

  // 2. Verificar plan_limits
  const { rows: limits } = await client.query(`
    SELECT pl.*, p.code as plan_code
    FROM plan_limits pl
    LEFT JOIN plans p ON p.id = pl.plan_id
    WHERE pl.user_id = $1
    ORDER BY pl.updated_at DESC
  `, [USER_ID]);

  console.log('Plan limits encontrados:', limits.length);
  limits.forEach(l => {
    console.log(`  - plan_code: ${l.plan_code}, appointments_limit: ${l.appointments_limit}`);
  });

  // 3. Verificar professionals
  const { rows: profs } = await client.query(`
    SELECT id, name, plan, role, is_active FROM professionals WHERE user_id = $1
  `, [USER_ID]);

  console.log('\nProfessionals:');
  profs.forEach(p => console.log(`  - ${p.name} | plan: ${p.plan} | role: ${p.role} | active: ${p.is_active}`));

  // 4. Simular exatamente a query do SubscriptionContext
  console.log('\n=== Simulando query do SubscriptionContext ===');
  const { rows: simQuery } = await client.query(`
    SELECT s.id, s.plan_id, s.stripe_subscription_id, s.stripe_customer_id,
           s.status, s.current_period_end, s.cancel_at_period_end,
           p.code, p.name, p.price
    FROM subscriptions s
    LEFT JOIN plans p ON p.id = s.plan_id
    WHERE s.user_id = $1
      AND s.status = 'active'
    ORDER BY s.created_at DESC
    LIMIT 1
  `, [USER_ID]);

  if (simQuery.length > 0) {
    console.log('✅ Query retornou resultado:');
    console.log('  plan code:', simQuery[0].code);
    console.log('  plan name:', simQuery[0].name);
    console.log('  status:', simQuery[0].status);
  } else {
    console.log('❌ Query NÃO retornou resultado — currentPlan vai ser FREE!');
    console.log('   Isso explica por que o sidebar mostra o item como locked.');
  }

  await client.end();
}

debug().catch(console.error);
