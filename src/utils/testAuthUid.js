import pg from 'pg'
import 'dotenv/config'

const { Client } = pg

async function testAuthUid() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL || process.env.DIRECT_URL
  })

  try {
    await client.connect()
    
    // Testar auth.uid() dentro de uma transação com contexto de segurança
    await client.query('BEGIN')
    try {
      await client.query(`
        SET LOCAL request.jwt.claim.sub = '6bdc0df8-2f7b-48a0-a78e-dcc05eda5154';
        SET LOCAL role = 'authenticated';
      `)
      const result = await client.query("SELECT auth.uid() as user_id")
      await client.query('COMMIT')
      console.log('Resultado auth.uid():', result.rows[0]?.user_id || 'Nenhum usuário encontrado')
    } catch (err) {
      await client.query('ROLLBACK')
      throw err
    }
    
  } catch (err) {
    console.error('Erro ao testar auth.uid():', err)
  } finally {
    await client.end()
  }
}

testAuthUid()
