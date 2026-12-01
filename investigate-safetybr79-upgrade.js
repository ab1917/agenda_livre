import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pg;

async function investigateUpgrade() {
  const client = new Client({
    connectionString: process.env.DIRECT_URL
  });

  try {
    await client.connect();
    console.log('🔍 Investigando upgrade do usuário comercial@safetybr79.com.br\n');

    // 1. Buscar usuário
    const userResult = await client.query(`
      SELECT id, email, created_at
      FROM auth.users
      WHERE email = 'comercial@safetybr79.com.br'
    `);

    if (userResult.rows.length === 0) {
      console.log('❌ Usuário não encontrado');
      return;
    }

    const user = userResult.rows[0];
    console.log('✅ Usuário encontrado:');
    console.log(`   ID: ${user.id}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Criado em: ${user.created_at}\n`);

    // 2. Buscar profissional
    const professionalResult = await client.query(`
      SELECT 
        id, 
        user_id, 
        name, 
        plan, 
        role,
        owner_user_id,
        is_active,
        created_at
      FROM professionals
      WHERE user_id = $1
    `, [user.id]);

    console.log('📋 Profissional:');
    if (professionalResult.rows.length > 0) {
      const prof = professionalResult.rows[0];
      console.log(`   ID: ${prof.id}`);
      console.log(`   Nome: ${prof.name}`);
      console.log(`   Plano: ${prof.plan}`);
      console.log(`   Role: ${prof.role || 'NULL (não definido)'}`);
      console.log(`   Owner User ID: ${prof.owner_user_id || 'NULL'}`);
      console.log(`   Ativo: ${prof.is_active}`);
      console.log(`   Criado em: ${prof.created_at}\n`);
    } else {
      console.log('   ❌ Nenhum profissional encontrado\n');
    }

    // 3. Buscar assinatura
    const subscriptionResult = await client.query(`
      SELECT 
        id,
        user_id,
        plan_id,
        status,
        stripe_subscription_id,
        stripe_customer_id,
        current_period_start,
        current_period_end,
        created_at,
        updated_at
      FROM subscriptions
      WHERE user_id = $1
      ORDER BY created_at DESC
      LIMIT 5
    `, [user.id]);

    console.log('💳 Assinaturas (últimas 5):');
    if (subscriptionResult.rows.length > 0) {
      subscriptionResult.rows.forEach((sub, index) => {
        console.log(`\n   ${index + 1}. ID: ${sub.id}`);
        console.log(`      Plan ID: ${sub.plan_id}`);
        console.log(`      Status: ${sub.status}`);
        console.log(`      Stripe Sub ID: ${sub.stripe_subscription_id || 'NULL'}`);
        console.log(`      Período: ${sub.current_period_start} até ${sub.current_period_end}`);
        console.log(`      Criado: ${sub.created_at}`);
        console.log(`      Atualizado: ${sub.updated_at}`);
      });
      console.log('');
    } else {
      console.log('   ❌ Nenhuma assinatura encontrada\n');
    }

    // 4. Buscar plan_limits
    const planLimitsResult = await client.query(`
      SELECT 
        id,
        user_id,
        plan_name,
        monthly_bookings_limit,
        services_limit,
        clients_limit,
        whatsapp_messages_limit,
        has_whatsapp_automation,
        has_payment_integration,
        created_at,
        updated_at
      FROM plan_limits
      WHERE user_id = $1
    `, [user.id]);

    console.log('📊 Plan Limits:');
    if (planLimitsResult.rows.length > 0) {
      const limits = planLimitsResult.rows[0];
      console.log(`   Plano: ${limits.plan_name}`);
      console.log(`   Agendamentos: ${limits.monthly_bookings_limit}`);
      console.log(`   Serviços: ${limits.services_limit}`);
      console.log(`   Clientes: ${limits.clients_limit}`);
      console.log(`   Mensagens WhatsApp: ${limits.whatsapp_messages_limit}`);
      console.log(`   WhatsApp Automation: ${limits.has_whatsapp_automation}`);
      console.log(`   Payment Integration: ${limits.has_payment_integration}`);
      console.log(`   Criado: ${limits.created_at}`);
      console.log(`   Atualizado: ${limits.updated_at}\n`);
    } else {
      console.log('   ❌ Nenhum plan_limits encontrado\n');
    }

    // 5. Verificar se há divergências
    console.log('🔍 Análise de Divergências:\n');
    
    const prof = professionalResult.rows[0];
    const sub = subscriptionResult.rows[0];
    const limits = planLimitsResult.rows[0];

    if (prof && sub) {
      if (prof.plan !== sub.plan_name) {
        console.log(`   ⚠️  DIVERGÊNCIA: professionals.plan (${prof.plan}) != subscriptions.plan_name (${sub.plan_name})`);
      } else {
        console.log(`   ✅ professionals.plan e subscriptions.plan_name estão sincronizados (${prof.plan})`);
      }
    }

    if (limits && sub) {
      if (limits.plan_name !== sub.plan_name) {
        console.log(`   ⚠️  DIVERGÊNCIA: plan_limits.plan_name (${limits.plan_name}) != subscriptions.plan_name (${sub.plan_name})`);
      } else {
        console.log(`   ✅ plan_limits.plan_name e subscriptions.plan_name estão sincronizados (${limits.plan_name})`);
      }
    }

    if (prof && limits) {
      if (prof.plan !== limits.plan_name) {
        console.log(`   ⚠️  DIVERGÊNCIA: professionals.plan (${prof.plan}) != plan_limits.plan_name (${limits.plan_name})`);
      } else {
        console.log(`   ✅ professionals.plan e plan_limits.plan_name estão sincronizados (${prof.plan})`);
      }
    }

    // 6. Verificar campos multi-profissional
    console.log('\n🔍 Verificação Multi-Profissional:\n');
    
    if (prof) {
      if (!prof.role) {
        console.log('   ⚠️  Campo "role" está NULL - precisa ser definido');
      } else {
        console.log(`   ✅ Campo "role" definido: ${prof.role}`);
      }

      if (prof.role === 'admin' && prof.owner_user_id !== null) {
        console.log('   ⚠️  Admin tem owner_user_id não-NULL - deveria ser NULL');
      } else if (prof.role === 'admin') {
        console.log('   ✅ Admin tem owner_user_id NULL (correto)');
      }
    }

    // 7. Verificar limites do plano Pro
    console.log('\n📋 Limites Esperados para Plano Pro:\n');
    console.log('   Agendamentos: 100/mês');
    console.log('   Serviços: 10');
    console.log('   Clientes: 1000');
    console.log('   Mensagens WhatsApp: 500/mês');
    console.log('   Profissionais: 10');
    console.log('   WhatsApp Automation: true');
    console.log('   Payment Integration: true');

    if (limits) {
      console.log('\n📋 Limites Atuais:\n');
      console.log(`   Agendamentos: ${limits.monthly_bookings_limit}`);
      console.log(`   Serviços: ${limits.services_limit}`);
      console.log(`   Clientes: ${limits.clients_limit}`);
      console.log(`   Mensagens WhatsApp: ${limits.whatsapp_messages_limit}`);
      console.log(`   WhatsApp Automation: ${limits.has_whatsapp_automation}`);
      console.log(`   Payment Integration: ${limits.has_payment_integration}`);
    }

    // 8. Verificar provider de autenticação
    console.log('\n🔐 Provider de Autenticação:\n');
    const identityResult = await client.query(`
      SELECT provider, created_at
      FROM auth.identities
      WHERE user_id = $1
    `, [user.id]);

    if (identityResult.rows.length > 0) {
      identityResult.rows.forEach(identity => {
        console.log(`   Provider: ${identity.provider}`);
        console.log(`   Criado em: ${identity.created_at}`);
      });
    }

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await client.end();
  }
}

investigateUpgrade();
