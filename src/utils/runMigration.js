import pg from 'pg'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { dirname } from 'path'
import 'dotenv/config'

const { Client } = pg
const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// Usar variável de ambiente em vez de string hardcoded
const connectionString = process.env.DATABASE_URL || process.env.DIRECT_URL

async function runMigration() {
  const client = new Client({ connectionString })
  await client.connect()
  
  try {
    const sql = fs.readFileSync('supabase/migrations/20250605000000_create_users_table.sql', 'utf8')
    await client.query(sql)
    console.log('Migration applied successfully')
  } catch (error) {
    console.error('Migration failed:', error)
  } finally {
    await client.end()
  }
}

runMigration()
