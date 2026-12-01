import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pg;

async function finalVerification() {
  const client = new Client({
    connectionString: process.env.DIRECT_URL
  });

  try {
    await client.connect();
    console.log('🎯 VERIFICAÇÃO FINAL - comercial@safetybr79.com.br\n');
    console.log('='.repeat(60));

    const userId = '612985af-b040-4c72-8d78-ccbe038973b1';

    // 1. Estado completo do usuário
    const fullState = await client.query(`
      SELECT 
        -- Dados do profissional
        p.id as professional_id,
        p.name as professional_name,
        p.plan as professional_plan,
        p.role as professional_role,
        p.is_active,
        
        -- Dados da assinatura
        s.id as subscription_id,
        s.status as subscription_status,
        s.stripe_subscription_id,
        sub_plan.code as subscription_plan_code,
        sub_plan.name as subscription_plan_name,
        sub_plan.price as subscription_price,
        sub_plan.professionals_limit,
        
        -- Dados do plan_limits
        pl.id as plan_limits_id,
        lim_plan.code as limits_plan_code,
        pl.appointments_limit,
        pl.appointments_used,
        pl.services_limit,
        pl.services_used,
        pl.clients_limit,
        pl.whatsapp_messages_limit,
        pl.whatsapp_messages_used,
        pl.current_period_start,
        pl.current_period_end,
        
        -- Dados do último pagamento
        sp.plan_name as last_payment_plan,
        sp.amount_cents as last_payment_amount,
        sp.payment_date as last_payment_date
        
      FROM professionals p
      LEFT JOIN subscriptions s ON p.user_id = s.user_id AND s.status = 'active'
      LEFT JOIN plans sub_plan ON s.plan_id = sub_plan.id
      LEFT JOIN plan_limits pl ON p.user_id = pl.user_id
      LEFT JOIN plans lim_plan ON pl.plan_id = lim_plan.id
      LEFT JOIN LATERAL (
        SELECT plan_name, amount_cents, payment_date
        FROM stripe_payments
        WHERE user_id = p.user_id
        ORDER BY payment_date DESC
        LIMIT 1
      ) sp ON true
      WHERE p.user_id = $1
      ORDER BY s.created_at DESC, pl.created_at DESC
      LIMIT 1
    `, [userId]);

    if (fullState.rows.length === 0) {
      console.log('❌ Usuário não encontrado');
      return;
    }

    const state = fullState.rows[0];

    console.log('\n📊 ESTADO COMPLETO:\n');
    
    console.log('👤 PROFISSIONAL:');
    console.log(`   Nome: ${state.professional_name}`);
    console.log(`   Plano: ${state.professional_plan}`);
    console.log(`   Role: ${state.professional_role}`);
    console.log(`   Ativo: ${state.is_active}`);
    
    console.log('\n💳 ASSINATURA:');
    console.log(`   Plano: ${state.subscription_plan_name} (${state.subscription_plan_code})`);
    console.log(`   Preço: R$ ${state.subscription_price}`);
    console.log(`   Status: ${state.subscription_status}`);
    console.log(`   Stripe Sub ID: ${state.stripe_subscription_id}`);
    
    console.log('\n📋 LIMITES DO PLANO:');
    console.log(`   Plano: ${state.limits_plan_code}`);
    console.log(`   Agendamentos: ${state.appointments_used}/${state.appointments_limit} por mês`);
    console.log(`   Serviços: ${state.services_used || 0}/${state.services_limit}`);
    console.log(`   Clientes: ${state.clients_limit}`);
    console.log(`   WhatsApp: ${state.whatsapp_messages_used}/${state.whatsapp_messages_limit} por mês`);
    console.log(`   Profissionais: ${state.professionals_limit}`);
    console.log(`   Período: ${state.current_period_start}`);
    console.log(`            até ${state.current_period_end}`);
    
    console.log('\n💰 ÚLTIMO PAGAMENTO:');
    console.log(`   Plano: ${state.last_payment_plan}`);
    console.log(`   Valor: R$ ${(state.last_payment_amount / 100).toFixed(2)}`);
    console.log(`   Data: ${state.last_payment_date}`);

    // 2. Verificar sincronização
    console.log('\n' + '='.repeat(60));
    console.log('🔍 VERIFICAÇÃO DE SINCRONIZAÇÃO:\n');

    const checks = {
      'professionals.plan ↔ subscription': state.professional_plan === state.subscription_plan_code.toLowerCase(),
      'subscription ↔ plan_limits': state.subscription_plan_code === state.limits_plan_code,
      'último pagamento ↔ subscription': state.last_payment_plan === state.subscription_plan_name
    };

    let allSynced = true;
    for (const [check, result] of Object.entries(checks)) {
      console.log(`   ${result ? '✅' : '❌'} ${check}`);
      if (!result) allSynced = false;
    }

    console.log('\n' + '='.repeat(60));
    
    if (allSynced) {
      console.log('✅ SUCESSO: TUDO SINCRONIZADO!');
      console.log('\n🎉 O usuário agora tem acesso completo ao plano Pro:');
      console.log(`   ✅ ${state.appointments_limit} agendamentos/mês`);
      console.log(`   ✅ ${state.services_limit} serviços`);
      console.log(`   ✅ ${state.clients_limit} clientes`);
      console.log(`   ✅ ${state.whatsapp_messages_limit} mensagens WhatsApp/mês`);
      console.log(`   ✅ ${state.professionals_limit} profissionais (multi-profissional habilitado)`);
    } else {
      console.log('⚠️  ATENÇÃO: Ainda há divergências');
      console.log('   Verifique os itens marcados com ❌ acima');
    }

    console.log('\n' + '='.repeat(60));

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await client.end();
  }
}

finalVerification();
