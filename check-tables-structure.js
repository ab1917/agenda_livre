import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pg;

async function checkStructure() {
  const client = new Client({
    connectionString: process.env.DIRECT_URL
  });

  try {
    await client.connect();
    console.log('🔍 Verificando estrutura das tabelas\n');

    // 1. Estrutura da tabela subscriptions
    console.log('📋 Estrutura da tabela subscriptions:');
    const subsColumns = await client.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'subscriptions'
      ORDER BY ordinal_position
    `);
    subsColumns.rows.forEach(col => {
      console.log(`   ${col.column_name}: ${col.data_type} (nullable: ${col.is_nullable})`);
    });

    // 2. Estrutura da tabela plan_limits
    console.log('\n📋 Estrutura da tabela plan_limits:');
    const limitsColumns = await client.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'plan_limits'
      ORDER BY ordinal_position
    `);
    limitsColumns.rows.forEach(col => {
      console.log(`   ${col.column_name}: ${col.data_type} (nullable: ${col.is_nullable})`);
    });

    // 3. Estrutura da tabela plans
    console.log('\n📋 Estrutura da tabela plans:');
    const plansColumns = await client.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'plans'
      ORDER BY ordinal_position
    `);
    plansColumns.rows.forEach(col => {
      console.log(`   ${col.column_name}: ${col.data_type} (nullable: ${col.is_nullable})`);
    });

    // 4. Buscar todos os planos disponíveis
    console.log('\n📋 Planos disponíveis:');
    const plansResult = await client.query(`
      SELECT id, code, name, price
      FROM plans
      ORDER BY price
    `);
    plansResult.rows.forEach(plan => {
      console.log(`   ${plan.code}: ${plan.name} - R$ ${plan.price} (ID: ${plan.id})`);
    });

    // 5. Buscar assinatura do usuário com join em plans
    console.log('\n💳 Assinatura do usuário comercial@safetybr79.com.br:');
    const userSub = await client.query(`
      SELECT 
        s.id,
        s.user_id,
        s.plan_id,
        s.status,
        s.stripe_subscription_id,
        p.code as plan_code,
        p.name as plan_name,
        p.price as plan_price
      FROM subscriptions s
      LEFT JOIN plans p ON s.plan_id = p.id
      WHERE s.user_id = '612985af-b040-4c72-8d78-ccbe038973b1'
      ORDER BY s.created_at DESC
      LIMIT 1
    `);
    
    if (userSub.rows.length > 0) {
      const sub = userSub.rows[0];
      console.log(`   Plan ID: ${sub.plan_id}`);
      console.log(`   Plan Code: ${sub.plan_code}`);
      console.log(`   Plan Name: ${sub.plan_name}`);
      console.log(`   Plan Price: R$ ${sub.plan_price}`);
      console.log(`   Status: ${sub.status}`);
    }

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await client.end();
  }
}

checkStructure();
