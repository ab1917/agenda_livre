import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pg;

async function checkAuthProviders() {
  const client = new Client({
    connectionString: process.env.DIRECT_URL
  });

  try {
    await client.connect();
    console.log('🔍 Verificando providers de autenticação\n');

    // 1. Buscar todos os usuários com assinaturas ativas
    console.log('📋 Usuários com assinaturas ativas:\n');
    const usersResult = await client.query(`
      SELECT 
        u.id,
        u.email,
        u.created_at as user_created,
        i.provider,
        i.created_at as identity_created,
        p.plan as prof_plan,
        p.role as prof_role,
        pl.code as subscription_plan,
        s.status as subscription_status
      FROM auth.users u
      LEFT JOIN auth.identities i ON u.id = i.user_id
      LEFT JOIN professionals p ON u.id = p.user_id
      LEFT JOIN subscriptions s ON u.id = s.user_id AND s.status = 'active'
      LEFT JOIN plans pl ON s.plan_id = pl.id
      WHERE s.id IS NOT NULL
      ORDER BY u.created_at DESC
      LIMIT 20
    `);

    const googleUsers = [];
    const emailUsers = [];

    usersResult.rows.forEach((user, index) => {
      console.log(`${index + 1}. ${user.email}`);
      console.log(`   Provider: ${user.provider || 'email'}`);
      console.log(`   Professional Plan: ${user.prof_plan || 'N/A'}`);
      console.log(`   Subscription Plan: ${user.subscription_plan || 'N/A'}`);
      console.log(`   Role: ${user.prof_role || 'N/A'}`);
      console.log(`   Status: ${user.subscription_status}`);
      
      const synced = user.prof_plan === user.subscription_plan?.toLowerCase();
      console.log(`   Sincronizado: ${synced ? '✅' : '❌'}\n`);

      if (user.provider === 'google') {
        googleUsers.push({ ...user, synced });
      } else {
        emailUsers.push({ ...user, synced });
      }
    });

    // 2. Análise por provider
    console.log('\n📊 Análise por Provider:\n');
    
    console.log(`Google OAuth: ${googleUsers.length} usuários`);
    const googleSynced = googleUsers.filter(u => u.synced).length;
    console.log(`   Sincronizados: ${googleSynced}/${googleUsers.length}`);
    if (googleUsers.length > 0 && googleSynced < googleUsers.length) {
      console.log('   ⚠️  Usuários dessincronizados:');
      googleUsers.filter(u => !u.synced).forEach(u => {
        console.log(`      - ${u.email}: prof=${u.prof_plan}, sub=${u.subscription_plan}`);
      });
    }

    console.log(`\nEmail/Password: ${emailUsers.length} usuários`);
    const emailSynced = emailUsers.filter(u => u.synced).length;
    console.log(`   Sincronizados: ${emailSynced}/${emailUsers.length}`);
    if (emailUsers.length > 0 && emailSynced < emailUsers.length) {
      console.log('   ⚠️  Usuários dessincronizados:');
      emailUsers.filter(u => !u.synced).forEach(u => {
        console.log(`      - ${u.email}: prof=${u.prof_plan}, sub=${u.subscription_plan}`);
      });
    }

    // 3. Verificar se comercial@safetybr79.com.br tem provider
    console.log('\n🔍 Detalhes do usuário comercial@safetybr79.com.br:\n');
    const targetUserResult = await client.query(`
      SELECT 
        u.id,
        u.email,
        u.email_confirmed_at,
        u.created_at,
        i.provider,
        i.provider_id,
        i.identity_data
      FROM auth.users u
      LEFT JOIN auth.identities i ON u.id = i.user_id
      WHERE u.email = 'comercial@safetybr79.com.br'
    `);

    if (targetUserResult.rows.length > 0) {
      const user = targetUserResult.rows[0];
      console.log(`   Email: ${user.email}`);
      console.log(`   Email confirmado: ${user.email_confirmed_at ? 'Sim' : 'Não'}`);
      console.log(`   Provider: ${user.provider || 'Nenhum (email/password)'}`);
      console.log(`   Provider ID: ${user.provider_id || 'N/A'}`);
      console.log(`   Criado em: ${user.created_at}`);
      
      if (user.identity_data) {
        console.log(`   Identity Data:`, JSON.stringify(user.identity_data, null, 2));
      }
    }

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await client.end();
  }
}

checkAuthProviders();
