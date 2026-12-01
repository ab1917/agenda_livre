import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pg;

async function fixAllPlanLimits() {
  const client = new Client({
    connectionString: process.env.DIRECT_URL
  });

  try {
    await client.connect();
    console.log('🔧 Corrigindo limites de todos os planos\n');

    // Limites corretos conforme planejamento
    const correctLimits = {
      'FREE': {
        appointments_limit: 10,
        services_limit: 2,
        clients_limit: 50,
        whatsapp_messages_limit: 0,
        professionals_limit: 1
      },
      'START': {
        appointments_limit: 100,
        services_limit: 10,
        clients_limit: 500,
        whatsapp_messages_limit: 500,
        professionals_limit: 1
      },
      'PRO': {
        appointments_limit: 400,
        services_limit: 100,
        clients_limit: 1000,
        whatsapp_messages_limit: 500,
        professionals_limit: 10
      },
      'SUPER_PLUS': {
        appointments_limit: 999999, // Ilimitado representado como número alto
        services_limit: 999999,
        clients_limit: 999999,
        whatsapp_messages_limit: 2000,
        professionals_limit: 100
      }
    };

    // Atualizar cada plano
    for (const [code, limits] of Object.entries(correctLimits)) {
      console.log(`🔧 Atualizando plano ${code}...`);
      
      const result = await client.query(`
        UPDATE plans
        SET 
          appointments_limit = $1,
          services_limit = $2,
          clients_limit = $3,
          whatsapp_messages_limit = $4,
          professionals_limit = $5,
          updated_at = NOW()
        WHERE code = $6
        RETURNING code, name
      `, [
        limits.appointments_limit,
        limits.services_limit,
        limits.clients_limit,
        limits.whatsapp_messages_limit,
        limits.professionals_limit,
        code
      ]);

      if (result.rows.length > 0) {
        console.log(`   ✅ ${result.rows[0].name} atualizado`);
      }
    }

    // Verificação final
    console.log('\n📋 Limites atualizados:\n');
    const finalResult = await client.query(`
      SELECT 
        code,
        name,
        price,
        appointments_limit,
        services_limit,
        clients_limit,
        whatsapp_messages_limit,
        professionals_limit
      FROM plans
      ORDER BY price
    `);

    finalResult.rows.forEach(plan => {
      console.log(`   ${plan.code} (${plan.name}) - R$ ${plan.price}`);
      console.log(`   - Agendamentos: ${plan.appointments_limit}/mês`);
      console.log(`   - Serviços: ${plan.services_limit}`);
      console.log(`   - Clientes: ${plan.clients_limit}`);
      console.log(`   - WhatsApp: ${plan.whatsapp_messages_limit}/mês`);
      console.log(`   - Profissionais: ${plan.professionals_limit}\n`);
    });

    console.log('✅ Todos os limites foram corrigidos!');

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await client.end();
  }
}

fixAllPlanLimits();
