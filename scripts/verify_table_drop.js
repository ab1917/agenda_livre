import { createClient } from '@supabase/supabase-js';
import { Pool } from 'pg';
import 'dotenv/config';

// Configuração do Supabase JS Client
const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

// Configuração do PostgreSQL Client para consultas diretas
const pool = new Pool({
  connectionString: process.env.DIRECT_URL
});

async function checkTable() {
  try {
    // Verifica se a tabela existe usando consulta SQL direta
    const query = `
      SELECT EXISTS (
        SELECT 1 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'profissionals'
      ) as exists;
    `;
    
    const res = await pool.query(query);
    console.log('Table exists:', res.rows[0].exists);
  } catch (err) {
    console.error('Error checking table:', err.message);
  } finally {
    await pool.end();
  }
}

checkTable();
