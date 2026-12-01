import pg from 'pg'
import 'dotenv/config'

const { Client } = pg

async function testAuthSchema() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL || process.env.DIRECT_URL
  })

  try {
    await client.connect()
    
    // Verificar permissões no schema auth
    const schemaPerms = await client.query(`
      SELECT r.rolname AS grantee, 
             CASE WHEN has_schema_privilege(r.rolname, 'auth', 'USAGE') THEN 'USAGE' ELSE 'none' END AS privilege
      FROM pg_catalog.pg_roles r
      WHERE r.rolname IN ('authenticated', 'anon', 'service_role')
    `)
    console.log('Permissões do schema auth:', schemaPerms.rows)

    // Verificar se a função auth.uid existe
    const funcExists = await client.query(`
      SELECT proname FROM pg_catalog.pg_proc 
      WHERE proname = 'uid' 
      AND pronamespace = (SELECT oid FROM pg_catalog.pg_namespace WHERE nspname = 'auth')
    `)
    console.log('Função auth.uid existe:', funcExists.rows.length > 0)

  } catch (err) {
    console.error('Erro ao verificar schema auth:', err)
  } finally {
    await client.end()
  }
}

testAuthSchema()
