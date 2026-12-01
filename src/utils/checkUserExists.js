import pg from 'pg'
import 'dotenv/config'

const { Client } = pg

async function checkUserExists() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL || process.env.DIRECT_URL
  })

  try {
    await client.connect()
    
    // Verificar se o usuário existe na tabela auth.users
    const userResult = await client.query(`
      SELECT id, email FROM auth.users 
      WHERE email = 'comercial@safetybr79.com.br'
    `)
    
    console.log('Usuário encontrado:', userResult.rows[0] || 'Nenhum usuário encontrado')

    // Verificar permissões na tabela auth.users
    const permResult = await client.query(`
      SELECT grantee, privilege_type 
      FROM information_schema.role_table_grants 
      WHERE table_name = 'users'
    `)
    console.log('Permissões da tabela auth.users:', permResult.rows)

  } catch (err) {
    console.error('Erro ao verificar usuário:', err)
  } finally {
    await client.end()
  }
}

checkUserExists()
