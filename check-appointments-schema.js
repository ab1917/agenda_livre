import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const { Client } = pg;

async function checkSchema() {
  const client = new Client({
    connectionString: process.env.DIRECT_URL
  });

  try {
    await client.connect();
    console.log('✅ Conectado ao banco');

    // Verificar schema da tabela appointments
    const result = await client.query(`
      SELECT 
        column_name,
        data_type,
        column_default,
        is_nullable
      FROM information_schema.columns
      WHERE table_name = 'appointments'
        AND column_name IN ('payment_method', 'payment_status', 'status')
      ORDER BY ordinal_position
    `);

    console.log('\n📋 Schema das colunas de pagamento:\n');
    result.rows.forEach(col => {
      console.log(`Coluna: ${col.column_name}`);
      console.log(`  Tipo: ${col.data_type}`);
      console.log(`  Default: ${col.column_default || 'NULL'}`);
      console.log(`  Nullable: ${col.is_nullable}`);
      console.log('');
    });

  } catch (error) {
    console.error('❌ Erro:', error.message);
  } finally {
    await client.end();
  }
}

checkSchema();
