const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
  connectionString: process.env.DIRECT_URL
});

async function checkUsersTable() {
  console.log('🔍 Verificando estrutura da tabela users...\n');
  
  try {
    await client.connect();
    console.log('✅ Conectado ao banco de dados\n');
    
    // Verificar estrutura da tabela users
    console.log('📊 Estrutura da tabela users:');
    const usersStructure = await client.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'users' 
      AND table_schema = 'public'
      ORDER BY ordinal_position
    `);
    
    usersStructure.rows.forEach(col => {
      console.log(`- ${col.column_name}: ${col.data_type} (${col.is_nullable === 'YES' ? 'nullable' : 'not null'})`);
    });
    
    // Mostrar alguns dados
    console.log('\n📋 Dados de exemplo da tabela users:');
    const usersData = await client.query(`
      SELECT * FROM users LIMIT 5
    `);
    
    usersData.rows.forEach((user, index) => {
      console.log(`${index + 1}. ID: ${user.id}`);
      Object.keys(user).forEach(key => {
        if (key !== 'id') {
          console.log(`   ${key}: ${user[key]}`);
        }
      });
      console.log('');
    });
    
    // Verificar auth.users também
    console.log('\n📊 Dados de auth.users:');
    const authUsersData = await client.query(`
      SELECT id, email, created_at FROM auth.users LIMIT 5
    `);
    
    authUsersData.rows.forEach((user, index) => {
      console.log(`${index + 1}. ${user.email} (ID: ${user.id})`);
    });
    
    // Tentar fazer join para ver se há correspondência
    console.log('\n🔗 Tentando fazer join entre auth.users e users:');
    const joinResult = await client.query(`
      SELECT au.id, au.email, u.*
      FROM auth.users au
      LEFT JOIN users u ON au.id = u.id
      LIMIT 5
    `);
    
    joinResult.rows.forEach((user, index) => {
      console.log(`${index + 1}. ${user.email} - Dados users:`, user.name || user.full_name || 'sem nome');
    });
    
  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await client.end();
  }
}

checkUsersTable();