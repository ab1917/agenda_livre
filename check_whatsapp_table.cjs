const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
  connectionString: process.env.DIRECT_URL
});

async function checkWhatsAppTable() {
  console.log('🔍 Verificando estrutura da tabela whatsapp_interactions...\n');
  
  try {
    await client.connect();
    console.log('✅ Conectado ao banco de dados\n');
    
    // Verificar estrutura da tabela whatsapp_interactions
    console.log('📊 Estrutura da tabela whatsapp_interactions:');
    const whatsappStructure = await client.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'whatsapp_interactions' 
      AND table_schema = 'public'
      ORDER BY ordinal_position
    `);
    
    whatsappStructure.rows.forEach(col => {
      console.log(`- ${col.column_name}: ${col.data_type} (${col.is_nullable === 'YES' ? 'nullable' : 'not null'})`);
    });
    
    // Mostrar alguns dados
    console.log('\n📋 Dados de exemplo da tabela whatsapp_interactions:');
    const whatsappData = await client.query(`
      SELECT * FROM whatsapp_interactions LIMIT 3
    `);
    
    whatsappData.rows.forEach((interaction, index) => {
      console.log(`${index + 1}. ID: ${interaction.id}`);
      Object.keys(interaction).forEach(key => {
        if (key !== 'id') {
          console.log(`   ${key}: ${interaction[key]}`);
        }
      });
      console.log('');
    });
    
    // Verificar também appointments
    console.log('\n📊 Estrutura da tabela appointments:');
    const appointmentsStructure = await client.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'appointments' 
      AND table_schema = 'public'
      ORDER BY ordinal_position
    `);
    
    appointmentsStructure.rows.forEach(col => {
      console.log(`- ${col.column_name}: ${col.data_type} (${col.is_nullable === 'YES' ? 'nullable' : 'not null'})`);
    });
    
  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await client.end();
  }
}

checkWhatsAppTable();