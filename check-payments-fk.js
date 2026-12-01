import pg from 'pg';
const { Client } = pg;

const client = new Client({
  connectionString: 'postgresql://postgres.dxurcwpunwrzispdckdh:NL76x1NmdfHMpRMT@aws-0-us-west-2.pooler.supabase.com:5432/postgres'
});

async function checkFK() {
  try {
    await client.connect();
    
    console.log('\n=== VERIFICANDO FOREIGN KEY ===');
    const { rows } = await client.query(`
      SELECT
        tc.table_name,
        kcu.column_name,
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_name = 'payments'
        AND kcu.column_name = 'booking_id'
    `);
    
    if (rows.length > 0) {
      console.log('\nForeign Key encontrada:');
      rows.forEach(row => {
        console.log({
          table: row.table_name,
          column: row.column_name,
          references_table: row.foreign_table_name,
          references_column: row.foreign_column_name
        });
      });
    } else {
      console.log('\n❌ Nenhuma foreign key encontrada');
    }
    
    // Verificar se existe tabela bookings
    console.log('\n=== VERIFICANDO TABELAS ===');
    const { rows: tables } = await client.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name IN ('bookings', 'appointments')
      ORDER BY table_name
    `);
    
    console.log('\nTabelas encontradas:', tables.map(t => t.table_name));
    
  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await client.end();
  }
}

checkFK();
