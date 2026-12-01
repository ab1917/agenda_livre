import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pg;

async function checkProfessionalsStructure() {
  const client = new Client({
    connectionString: process.env.DIRECT_URL
  });

  try {
    await client.connect();
    console.log('🔍 Verificando estrutura da tabela professionals\n');

    // Estrutura da tabela
    const columnsResult = await client.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'professionals'
      ORDER BY ordinal_position
    `);

    console.log('📋 Colunas da tabela professionals:');
    columnsResult.rows.forEach(col => {
      console.log(`   ${col.column_name}: ${col.data_type} (nullable: ${col.is_nullable})`);
    });

    // Dados do usuário comercial@safetybr79.com.br
    console.log('\n📋 Dados do profissional comercial@safetybr79.com.br:');
    const profData = await client.query(`
      SELECT *
      FROM professionals
      WHERE user_id = '612985af-b040-4c72-8d78-ccbe038973b1'
    `);

    if (profData.rows.length > 0) {
      const prof = profData.rows[0];
      console.log('\n   Dados disponíveis:');
      Object.entries(prof).forEach(([key, value]) => {
        console.log(`   ${key}: ${value}`);
      });
    }

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await client.end();
  }
}

checkProfessionalsStructure();
