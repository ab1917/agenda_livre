import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pg;

async function checkStripePayments() {
  const client = new Client({
    connectionString: process.env.DIRECT_URL
  });

  try {
    await client.connect();
    console.log('🔍 Verificando tabela stripe_payments\n');

    const userId = '612985af-b040-4c72-8d78-ccbe038973b1';

    // 1. Verificar estrutura da tabela
    console.log('📋 Estrutura da tabela stripe_payments:');
    const columnsResult = await client.query(`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_name = 'stripe_payments'
      ORDER BY ordinal_position
    `);
    
    columnsResult.rows.forEach(col => {
      console.log(`   ${col.column_name}: ${col.data_type}`);
    });

    // 2. Buscar pagamentos do usuário
    console.log('\n💳 Pagamentos do usuário comercial@safetybr79.com.br:');
    const paymentsResult = await client.query(`
      SELECT 
        id,
        stripe_payment_intent_id,
        amount_cents,
        plan_name,
        billing_period,
        status,
        payment_date,
        period_start,
        period_end,
        next_billing_date,
        created_at
      FROM stripe_payments
      WHERE user_id = $1
      ORDER BY payment_date DESC
      LIMIT 5
    `, [userId]);

    if (paymentsResult.rows.length === 0) {
      console.log('   ⚠️  Nenhum pagamento encontrado');
    } else {
      paymentsResult.rows.forEach((payment, index) => {
        console.log(`\n   ${index + 1}. Pagamento ID: ${payment.id}`);
        console.log(`      Plan Name: ${payment.plan_name}`);
        console.log(`      Valor: R$ ${(payment.amount_cents / 100).toFixed(2)}`);
        console.log(`      Status: ${payment.status}`);
        console.log(`      Data: ${payment.payment_date}`);
        console.log(`      Período: ${payment.period_start} até ${payment.period_end}`);
        console.log(`      Próxima cobrança: ${payment.next_billing_date}`);
      });
    }

    // 3. Comparar com assinatura atual
    console.log('\n\n📊 Comparação com Assinatura Atual:');
    const comparisonResult = await client.query(`
      SELECT 
        s.plan_id,
        pl.code as subscription_plan_code,
        pl.name as subscription_plan_name,
        pl.price as subscription_price,
        sp.plan_name as last_payment_plan_name,
        sp.amount_cents as last_payment_amount
      FROM subscriptions s
      JOIN plans pl ON s.plan_id = pl.id
      LEFT JOIN LATERAL (
        SELECT plan_name, amount_cents
        FROM stripe_payments
        WHERE user_id = s.user_id
        ORDER BY payment_date DESC
        LIMIT 1
      ) sp ON true
      WHERE s.user_id = $1 AND s.status = 'active'
    `, [userId]);

    if (comparisonResult.rows.length > 0) {
      const comp = comparisonResult.rows[0];
      console.log(`   Assinatura Atual: ${comp.subscription_plan_name} (${comp.subscription_plan_code}) - R$ ${comp.subscription_price}`);
      console.log(`   Último Pagamento: ${comp.last_payment_plan_name} - R$ ${(comp.last_payment_amount / 100).toFixed(2)}`);
      
      const planMatch = comp.last_payment_plan_name === comp.subscription_plan_name;
      const priceMatch = comp.last_payment_amount === Math.round(comp.subscription_price * 100);
      
      console.log(`\n   Plano sincronizado: ${planMatch ? '✅' : '❌'}`);
      console.log(`   Preço sincronizado: ${priceMatch ? '✅' : '❌'}`);
      
      if (!planMatch || !priceMatch) {
        console.log('\n   ⚠️  DIVERGÊNCIA DETECTADA!');
        console.log('   Isso pode causar exibição incorreta no dashboard.');
      }
    }

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await client.end();
  }
}

checkStripePayments();
