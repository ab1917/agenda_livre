import pg from 'pg'
import 'dotenv/config'

const { Client } = pg

async function checkPermissions() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL || process.env.DIRECT_URL
  })

  try {
    await client.connect()
    
    // Verificar políticas RLS da tabela profissionals
    const rlsResult = await client.query(`
      SELECT * FROM pg_policies 
      WHERE tablename = 'profissionals'
    `)
    console.log('Políticas RLS:', rlsResult.rows)

    // Verificar permissões básicas
    const permResult = await client.query(`
      SELECT grantee, privilege_type 
      FROM information_schema.role_table_grants 
      WHERE table_name = 'profissionals'
    `)
    console.log('Permissões da tabela:', permResult.rows)

  } catch (err) {
    console.error('Erro ao verificar permissões:', err)
  } finally {
    await client.end()
  }
}

checkPermissions()
