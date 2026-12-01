import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pg;

async function validateUpgradeSystem() {
  const client = new Client({
    connectionString: process.env.DIRECT_URL
  });

  try {
    await client.connect();
    console.log('🔍 VALIDAÇÃO DO SISTEMA DE UPGRADES\n');
    console.log('='.repeat(60));

    let allChecks = true;

    // 1. Verificar se a trigger existe
    console.log('\n1️⃣ Verificando trigger de sincronização automática...');
    const triggerCheck = await client.query(`
      SELECT 
        trigger_name,
        event_manipulation,
        action_statement
      FROM information_schema.triggers
      WHERE trigger_name LIKE '%sync_professional_plan%'
    `);

    if (triggerCheck.rows.length >= 2) {
      console.log('   ✅ Triggers encontradas:');
      triggerCheck.rows.forEach(t => {
        console.log(`      - ${t.trigger_name} (${t.event_manipulation})`);
      });
    } else {
      console.log('   ❌ Triggers não encontradas ou incompletas');
      allChecks = false;
    }

    // 2. Verificar limites dos planos
    console.log('\n2️⃣ Verificando limites dos planos...');
    const plansCheck = await client.query(`
      SELECT code, professionals_limit
      FROM plans
      ORDER BY price
    `);

    const expectedProfLimits = { FREE: 1, START: 1, PRO: 10, SUPER_PLUS: 100 };
    let plansOk = true;

    plansCheck.rows.forEach(plan => {
      const expected = expectedProfLimits[plan.code];
      const correct = plan.professionals_limit === expected;
      console.log(`   ${correct ? '✅' : '❌'} ${plan.code}: ${plan.professionals_limit} profissionais (esperado: ${expected})`);
      if (!correct) plansOk = false;
    });

    if (!plansOk) allChecks = false;

    // 3. Verificar sincronização de todos os usuários
    console.log('\n3️⃣ Verificando sincronização de usuários...');
    const syncCheck = await client.query(`
      SELECT 
        u.email,
        p.plan as prof_plan,
        pl.code as sub_plan
      FROM professionals p
      JOIN subscriptions s ON p.user_id = s.user_id AND s.status = 'active'
      JOIN plans pl ON s.plan_id = pl.id
      JOIN auth.users u ON p.user_id = u.id
      WHERE p.plan != LOWER(pl.code)
    `);

    if (syncCheck.rows.length === 0) {
      console.log('   ✅ Todos os usuários sincronizados');
    } else {
      console.log(`   ❌ ${syncCheck.rows.length} usuários dessincronizados:`);
      syncCheck.rows.forEach(u => {
        console.log(`      - ${u.email}: prof=${u.prof_plan}, sub=${u.sub_plan}`);
      });
      allChecks = false;
    }

    // 4. Verificar se comercial@safetybr79.com.br está OK
    console.log('\n4️⃣ Verificando comercial@safetybr79.com.br...');
    const targetCheck = await client.query(`
      SELECT 
        p.plan as prof_plan,
        p.role,
        pl.code as sub_plan,
        lim_pl.code as limits_plan,
        sp.plan_name as payment_plan,
        pl_limits.professionals_limit
      FROM professionals p
      JOIN subscriptions s ON p.user_id = s.user_id AND s.status = 'active'
      JOIN plans pl ON s.plan_id = pl.id
      LEFT JOIN plan_limits plim ON p.user_id = plim.user_id
      LEFT JOIN plans lim_pl ON plim.plan_id = lim_pl.id
      LEFT JOIN plans pl_limits ON s.plan_id = pl_limits.id
      LEFT JOIN LATERAL (
        SELECT plan_name
        FROM stripe_payments
        WHERE user_id = p.user_id
        ORDER BY payment_date DESC
        LIMIT 1
      ) sp ON true
      WHERE p.user_id = '612985af-b040-4c72-8d78-ccbe038973b1'
    `);

    if (targetCheck.rows.length > 0) {
      const t = targetCheck.rows[0];
      const profOk = t.prof_plan === 'pro';
      const subOk = t.sub_plan === 'PRO';
      const limitsOk = t.limits_plan === 'PRO';
      const paymentOk = t.payment_plan === 'Pro';
      const roleOk = t.role === 'admin';
      const profLimitOk = t.professionals_limit === 10;

      console.log(`   ${profOk ? '✅' : '❌'} professionals.plan: ${t.prof_plan}`);
      console.log(`   ${roleOk ? '✅' : '❌'} professionals.role: ${t.role}`);
      console.log(`   ${subOk ? '✅' : '❌'} subscription plan: ${t.sub_plan}`);
      console.log(`   ${limitsOk ? '✅' : '❌'} plan_limits plan: ${t.limits_plan}`);
      console.log(`   ${paymentOk ? '✅' : '❌'} último pagamento: ${t.payment_plan}`);
      console.log(`   ${profLimitOk ? '✅' : '❌'} limite de profissionais: ${t.professionals_limit}`);

      if (!profOk || !subOk || !limitsOk || !paymentOk || !roleOk || !profLimitOk) {
        allChecks = false;
      }
    } else {
      console.log('   ❌ Usuário não encontrado');
      allChecks = false;
    }

    // 5. Verificar webhook (se tabela existe)
    console.log('\n5️⃣ Verificando função do webhook...');
    try {
      const webhookCheck = await client.query(`
        SELECT proname
        FROM pg_proc
        WHERE proname = 'sync_professional_plan_on_subscription_change'
      `);

      if (webhookCheck.rows.length > 0) {
        console.log('   ✅ Função de sincronização existe');
      } else {
        console.log('   ⚠️  Função de sincronização não encontrada');
      }
    } catch (err) {
      console.log('   ⚠️  Não foi possível verificar função');
    }

    // Resultado final
    console.log('\n' + '='.repeat(60));
    if (allChecks) {
      console.log('✅ SISTEMA DE UPGRADES VALIDADO COM SUCESSO!');
      console.log('✅ Todos os componentes estão funcionando corretamente');
    } else {
      console.log('⚠️  ATENÇÃO: Alguns problemas foram detectados');
      console.log('   Execute os scripts de correção conforme necessário');
    }
    console.log('='.repeat(60));

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await client.end();
  }
}

validateUpgradeSystem();
