import pg from 'pg'
import 'dotenv/config'

const { Client } = pg

async function testConnection() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL || process.env.DIRECT_URL
  })

  try {
    await client.connect()
    console.log('✅ Conexão bem-sucedida com o banco de dados')
    const res = await client.query('SELECT NOW()')
    console.log('⏱️ Hora atual do servidor:', res.rows[0].now)
  } catch (err) {
    console.error('❌ Erro na conexão:', err.message)
  } finally {
    await client.end()
  }
}

testConnection()
