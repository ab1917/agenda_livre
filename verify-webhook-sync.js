import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pg;

async function verifyWebhookSync() {
  const client = new Client({
    connectionString: process.env.DIRECT_URL
  });

  try {
    await client.connect();
    console.log('🔍 Verificando sincronização do webhook para comercial@safetybr79.com.br\n');

    const userId = '612985af-b040-4c72-8d78-ccbe038973b1';

    // 1. Verificar eventos do webhook registrados
    console.log('📋 Últimos eventos do webhook para este usuário:');
    const eventsResult = await client.query(`
      SELECT 
        event_id,
        event_type,
        created_at,
        event_data->>'id' as stripe_id
      FROM webhook_events
      WHERE event_data->>'customer' IN (
        SELECT stripe_customer_id 
        FROM subscriptions 
        WHERE user_id = $1
      )
      ORDER BY created_at DESC
      LIMIT 10
    `, [userId]);

    if (eventsResult.rows.length > 0) {
      eventsResult.rows.forEach((event, index) => {
        console.log(`   ${index + 1}. ${event.event_type} (${event.created_at})`);
        console.log(`      Event ID: ${event.event_id}`);
      });
    } else {
      console.log('   ⚠️  Nenhum evento encontrado (tabela webhook_events pode não existir)');
    }

    // 2. Verificar histórico de mudanças em professionals
    console.log('\n📋 Histórico de mudanças em professionals:');
    const profHistory = await client.query(`
      SELECT plan, updated_at
      FROM professionals
      WHERE user_id = $1
      ORDER BY updated_at DESC
      LIMIT 5
    `, [userId]);

    profHistory.rows.forEach((row, index) => {
      console.log(`   ${index + 1}. Plano: ${row.plan} (atualizado em: ${row.updated_at})`);
    });

    // 3. Verificar histórico de plan_limits
    console.log('\n📋 Histórico de plan_limits:');
    const limitsHistory = await client.query(`
      SELECT 
        pl.id,
        p.code as plan_code,
        pl.appointments_limit,
        pl.services_limit,
        pl.whatsapp_messages_limit,
        pl.current_period_start,
        pl.current_period_end,
        pl.created_at
      FROM plan_limits pl
      JOIN plans p ON pl.plan_id = p.id
      WHERE pl.user_id = $1
      ORDER BY pl.created_at DESC
      LIMIT 5
    `, [userId]);

    limitsHistory.rows.forEach((row, index) => {
      console.log(`   ${index + 1}. Plano: ${row.plan_code}`);
      console.log(`      Limites: ${row.appointments_limit} agendamentos, ${row.services_limit} serviços, ${row.whatsapp_messages_limit} WhatsApp`);
      console.log(`      Período: ${row.current_period_start} até ${row.current_period_end}`);
      console.log(`      Criado: ${row.created_at}\n`);
    });

    // 4. Verificar se há múltiplas assinaturas ativas (problema de duplicação)
    console.log('📋 Verificando assinaturas duplicadas:');
    const duplicatesResult = await client.query(`
      SELECT 
        id,
        stripe_subscription_id,
        status,
        created_at
      FROM subscriptions
      WHERE user_id = $1
      ORDER BY created_at DESC
    `, [userId]);

    console.log(`   Total de assinaturas: ${duplicatesResult.rows.length}`);
    const activeCount = duplicatesResult.rows.filter(s => s.status === 'active').length;
    console.log(`   Assinaturas ativas: ${activeCount}`);
    
    if (activeCount > 1) {
      console.log('\n   ⚠️  PROBLEMA: Múltiplas assinaturas ativas detectadas!');
      duplicatesResult.rows.forEach((sub, index) => {
        if (sub.status === 'active') {
          console.log(`      ${index + 1}. ${sub.stripe_subscription_id} (${sub.status}) - ${sub.created_at}`);
        }
      });
    }

    // 5. Verificar provider de autenticação
    console.log('\n🔐 Provider de Autenticação:');
    const identityResult = await client.query(`
      SELECT provider, created_at
      FROM auth.identities
      WHERE user_id = $1
    `, [userId]);

    if (identityResult.rows.length > 0) {
      identityResult.rows.forEach(identity => {
        console.log(`   Provider: ${identity.provider} (criado em: ${identity.created_at})`);
      });
    }

    // 6. Resumo final
    console.log('\n📊 RESUMO DA SINCRONIZAÇÃO:\n');
    
    const summary = await client.query(`
      SELECT 
        p.plan as prof_plan,
        p.role as prof_role,
        sub_plan.code as subscription_plan,
        lim_plan.code as limits_plan,
        s.status as subscription_status,
        pl.appointments_limit,
        pl.services_limit,
        pl.whatsapp_messages_limit,
        lim_plan.professionals_limit
      FROM professionals p
      LEFT JOIN subscriptions s ON p.user_id = s.user_id AND s.status = 'active'
      LEFT JOIN plans sub_plan ON s.plan_id = sub_plan.id
      LEFT JOIN plan_limits pl ON p.user_id = pl.user_id
      LEFT JOIN plans lim_plan ON pl.plan_id = lim_plan.id
      WHERE p.user_id = $1
      ORDER BY s.created_at DESC, pl.created_at DESC
      LIMIT 1
    `, [userId]);

    if (summary.rows.length > 0) {
      const s = summary.rows[0];
      console.log('   professionals.plan:', s.prof_plan);
      console.log('   professionals.role:', s.prof_role);
      console.log('   subscription plan:', s.subscription_plan);
      console.log('   plan_limits plan:', s.limits_plan);
      console.log('   subscription status:', s.subscription_status);
      console.log('\n   Limites Atuais:');
      console.log(`   - Agendamentos: ${s.appointments_limit}/mês`);
      console.log(`   - Serviços: ${s.services_limit}`);
      console.log(`   - WhatsApp: ${s.whatsapp_messages_limit}/mês`);
      console.log(`   - Profissionais: ${s.professionals_limit}`);

      const allSynced = 
        s.prof_plan === s.subscription_plan.toLowerCase() &&
        s.subscription_plan === s.limits_plan;

      console.log('\n' + '='.repeat(60));
      if (allSynced) {
        console.log('✅ TUDO SINCRONIZADO CORRETAMENTE!');
      } else {
        console.log('⚠️  AINDA HÁ DIVERGÊNCIAS');
      }
      console.log('='.repeat(60));
    }

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await client.end();
  }
}

verifyWebhookSync();
