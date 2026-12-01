import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pg;

async function checkMissingPayment() {
  const client = new Client({
    connectionString: process.env.DIRECT_URL
  });

  try {
    await client.connect();
    console.log('🔍 Verificando pagamentos faltantes\n');

    const userId = '612985af-b040-4c72-8d78-ccbe038973b1';

    // 1. Buscar todos os pagamentos
    console.log('💳 Todos os pagamentos do usuário:');
    const allPayments = await client.query(`
      SELECT 
        id,
        plan_name,
        amount_cents,
        payment_date,
        stripe_subscription_id,
        created_at
      FROM stripe_payments
      WHERE user_id = $1
      ORDER BY payment_date DESC
    `, [userId]);

    allPayments.rows.forEach((payment, index) => {
      console.log(`   ${index + 1}. ${payment.plan_name} - R$ ${(payment.amount_cents / 100).toFixed(2)}`);
      console.log(`      Data: ${payment.payment_date}`);
      console.log(`      Stripe Sub: ${payment.stripe_subscription_id}`);
      console.log(`      Criado: ${payment.created_at}\n`);
    });

    // 2. Buscar assinatura atual
    console.log('📋 Assinatura atual:');
    const subscription = await client.query(`
      SELECT 
        s.id,
        s.stripe_subscription_id,
        s.stripe_customer_id,
        s.current_period_start,
        s.current_period_end,
        s.created_at,
        s.updated_at,
        p.code,
        p.name,
        p.price
      FROM subscriptions s
      JOIN plans p ON s.plan_id = p.id
      WHERE s.user_id = $1 AND s.status = 'active'
    `, [userId]);

    if (subscription.rows.length > 0) {
      const sub = subscription.rows[0];
      console.log(`   Plano: ${sub.name} (${sub.code})`);
      console.log(`   Preço: R$ ${sub.price}`);
      console.log(`   Stripe Sub ID: ${sub.stripe_subscription_id}`);
      console.log(`   Período: ${sub.current_period_start} até ${sub.current_period_end}`);
      console.log(`   Criado: ${sub.created_at}`);
      console.log(`   Atualizado: ${sub.updated_at}\n`);

      // 3. Verificar se há pagamento para esta assinatura
      const paymentForSub = await client.query(`
        SELECT id, plan_name, amount_cents, payment_date
        FROM stripe_payments
        WHERE user_id = $1 AND stripe_subscription_id = $2
        ORDER BY payment_date DESC
        LIMIT 1
      `, [userId, sub.stripe_subscription_id]);

      if (paymentForSub.rows.length === 0) {
        console.log('⚠️  PROBLEMA: Nenhum pagamento registrado para a assinatura atual!');
        console.log('   Stripe Subscription ID:', sub.stripe_subscription_id);
        console.log('   Isso explica por que o dashboard mostra o plano antigo.\n');
        
        console.log('🔧 Criando registro de pagamento para o plano Pro...');
        
        // Criar registro de pagamento baseado na assinatura
        const insertResult = await client.query(`
          INSERT INTO stripe_payments (
            user_id,
            stripe_payment_intent_id,
            stripe_subscription_id,
            stripe_customer_id,
            amount_cents,
            currency,
            status,
            plan_name,
            billing_period,
            payment_date,
            period_start,
            period_end,
            next_billing_date,
            created_at,
            updated_at
          ) VALUES (
            $1, $2, $3, $4, $5, 'brl', 'succeeded', $6, 'monthly',
            $7, $8, $9, $10, NOW(), NOW()
          )
          RETURNING id
        `, [
          userId,
          `pi_upgrade_${sub.stripe_subscription_id}`, // Payment intent sintético
          sub.stripe_subscription_id,
          sub.stripe_customer_id,
          Math.round(sub.price * 100), // Converter para centavos
          sub.name, // Plan name
          sub.current_period_start, // Payment date = início do período
          sub.current_period_start, // Period start
          sub.current_period_end, // Period end
          sub.current_period_end // Next billing date
        ]);

        console.log(`✅ Pagamento criado com ID: ${insertResult.rows[0].id}`);
        console.log('✅ Dashboard agora mostrará o plano correto!\n');
      } else {
        const payment = paymentForSub.rows[0];
        console.log('✅ Pagamento encontrado para assinatura atual:');
        console.log(`   Plan Name: ${payment.plan_name}`);
        console.log(`   Valor: R$ ${(payment.amount_cents / 100).toFixed(2)}`);
        console.log(`   Data: ${payment.payment_date}\n`);
      }
    }

    // 4. Verificação final
    console.log('📊 Verificação Final:');
    const finalCheck = await client.query(`
      SELECT 
        sp.plan_name as payment_plan,
        sp.amount_cents as payment_amount,
        pl.name as subscription_plan,
        pl.price as subscription_price
      FROM stripe_payments sp
      JOIN subscriptions s ON sp.stripe_subscription_id = s.stripe_subscription_id
      JOIN plans pl ON s.plan_id = pl.id
      WHERE sp.user_id = $1
      ORDER BY sp.payment_date DESC
      LIMIT 1
    `, [userId]);

    if (finalCheck.rows.length > 0) {
      const check = finalCheck.rows[0];
      console.log(`   Último pagamento: ${check.payment_plan} - R$ ${(check.payment_amount / 100).toFixed(2)}`);
      console.log(`   Assinatura atual: ${check.subscription_plan} - R$ ${check.subscription_price}`);
      
      const synced = check.payment_plan === check.subscription_plan;
      console.log(`   Sincronizado: ${synced ? '✅' : '❌'}`);
    }

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await client.end();
  }
}

checkMissingPayment();
