import pg from 'pg';
import fs from 'fs';
const { Client } = pg;

const client = new Client({
  connectionString: 'postgresql://postgres.dxurcwpunwrzispdckdh:NL76x1NmdfHMpRMT@aws-0-us-west-2.pooler.supabase.com:5432/postgres'
});

async function applyFix() {
  try {
    await client.connect();
    
    console.log('\n=== APLICANDO CORREÇÃO DA FOREIGN KEY ===');
    
    const sql = fs.readFileSync('fix-payments-fk.sql', 'utf8');
    
    await client.query(sql);
    
    console.log('\n✅ Foreign key corrigida com sucesso!');
    console.log('payments.booking_id agora referencia appointments.id');
    
  } catch (error) {
    console.error('❌ Erro:', error.message);
  } finally {
    await client.end();
  }
}

applyFix();
