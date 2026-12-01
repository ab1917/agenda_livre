const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
  connectionString: process.env.DIRECT_URL
});

async function checkDatabaseStructure() {
  console.log('🔍 Verificando estrutura do banco de dados...\n');
  
  try {
    await client.connect();
    console.log('✅ Conectado ao banco de dados\n');
    
    // 1. Listar todos os schemas
    console.log('📋 Schemas disponíveis:');
    const schemasResult = await client.query(`
      SELECT schema_name 
      FROM information_schema.schemata 
      WHERE schema_name NOT IN ('information_schema', 'pg_catalog', 'pg_toast')
      ORDER BY schema_name
    `);
    
    schemasResult.rows.forEach(row => {
      console.log(`- ${row.schema_name}`);
    });
    
    // 2. Listar tabelas no schema public
    console.log('\n📊 Tabelas no schema public:');
    const tablesResult = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
    
    tablesResult.rows.forEach(row => {
      console.log(`- ${row.table_name}`);
    });
    
    // 3. Verificar se existe tabela de usuários (pode ser auth.users)
    console.log('\n👥 Verificando tabelas de usuários...');
    
    // Tentar auth.users
    try {
      const authUsersResult = await client.query(`
        SELECT id, email, created_at 
        FROM auth.users 
        LIMIT 5
      `);
      
      console.log('✅ Tabela auth.users encontrada:');
      authUsersResult.rows.forEach(user => {
        console.log(`- ${user.email} (ID: ${user.id})`);
      });
    } catch (error) {
      console.log('❌ Tabela auth.users não acessível');
    }
    
    // 4. Verificar tabelas relacionadas a subscription
    const subscriptionTables = ['subscriptions', 'plans', 'plan_limits', 'appointments', 'whatsapp_logs'];
    
    console.log('\n📋 Verificando tabelas de subscription:');
    for (const tableName of subscriptionTables) {
      try {
        const result = await client.query(`
          SELECT COUNT(*) as count 
          FROM ${tableName} 
          LIMIT 1
        `);
        console.log(`✅ ${tableName}: ${result.rows[0].count} registros`);
      } catch (error) {
        console.log(`❌ ${tableName}: não encontrada`);
      }
    }
    
    // 5. Se subscriptions existe, vamos ver sua estrutura
    try {
      console.log('\n📊 Estrutura da tabela subscriptions:');
      const subscriptionsStructure = await client.query(`
        SELECT column_name, data_type, is_nullable 
        FROM information_schema.columns 
        WHERE table_name = 'subscriptions' 
        AND table_schema = 'public'
        ORDER BY ordinal_position
      `);
      
      subscriptionsStructure.rows.forEach(col => {
        console.log(`- ${col.column_name}: ${col.data_type} (${col.is_nullable === 'YES' ? 'nullable' : 'not null'})`);
      });
      
      // Mostrar alguns dados
      const subscriptionsData = await client.query(`
        SELECT * FROM subscriptions LIMIT 3
      `);
      
      console.log('\n📋 Dados de exemplo:');
      subscriptionsData.rows.forEach((sub, index) => {
        console.log(`${index + 1}. User ID: ${sub.user_id}, Status: ${sub.status}, Plan: ${sub.plan_id}`);
      });
      
    } catch (error) {
      console.log('❌ Erro ao verificar subscriptions:', error.message);
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  } finally {
    await client.end();
  }
}

checkDatabaseStructure();