import pg from 'pg'
import 'dotenv/config'

const { Client } = pg

async function fixAuthPermissions() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL || process.env.DIRECT_URL
  })

  try {
    await client.connect()
    
    // Conceder permissões no schema auth
    await client.query(`
      GRANT USAGE ON SCHEMA auth TO authenticated, anon, service_role;
      GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated, anon, service_role;
    `)
    console.log('✅ Permissões concedidas com sucesso')

  } catch (err) {
    console.error('❌ Erro ao conceder permissões:', err)
  } finally {
    await client.end()
  }
}

fixAuthPermissions()
