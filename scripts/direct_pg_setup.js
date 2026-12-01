const { Client } = require('pg');
require('dotenv').config();

async function createProfessionalForUser() {
  const client = new Client({
    connectionString: process.env.DIRECT_URL
  });

  try {
    await client.connect();
    
    const userId = '6bdc0df8-2f7b-48a0-a78e-dcc05eda5154';
    console.log('📝 Criando profissional para usuário existente...');

    // 1. Desativar temporariamente o RLS
    await client.query('ALTER TABLE professionals DISABLE ROW LEVEL SECURITY');

    // 2. Inserir profissional
    const res = await client.query(`
      INSERT INTO professionals (
        user_id, name, slug, phone, whatsapp_number, plan, address, bio
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `, [
      userId,
      'Profissional Comercial',
      `comercial-${userId.substring(0, 8)}`,
      '(11) 99999-9999',
      '(11) 99999-9999',
      'free',
      'Endereço comercial',
      'Perfil comercial'
    ]);

    // 3. Reativar RLS
    await client.query('ALTER TABLE professionals ENABLE ROW LEVEL SECURITY');

    console.log('✅ Profissional criado:', res.rows[0]);
    console.log('🔗 Acesse: http://localhost:8008/app/setup');
    return res.rows[0];
  } catch (error) {
    console.error('❌ Erro ao criar profissional:', error);
    throw error;
  } finally {
    await client.end();
  }
}

createProfessionalForUser();
