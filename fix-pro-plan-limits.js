import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pg;

async function fixProPlanLimits() {
  const client = new Client({
    connectionString: process.env.DIRECT_URL
  });

  try {
    await client.connect();
    console.log('🔧 Corrigindo limites do plano Pro\n');

    // 1. Verificar limites atuais do plano Pro
    console.log('📋 Limites atuais do plano Pro:');
    const proPlanResult = await client.query(`
      SELECT 
        id,
        code,
        name,
        appointments_limit,
        services_limit,
        clients_limit,
        whatsapp_messages_limit,
        professionals_limit
      FROM plans
      WHERE code = 'PRO'
    `);

    if (proPlanResult.rows.length === 0) {
      console.log('❌ Plano Pro não encontrado');
      return;
    }

    const proPlan = proPlanResult.rows[0];
    console.log(`   Agendamentos: ${proPlan.appointments_limit}`);
    console.log(`   Serviços: ${proPlan.services_limit}`);
    console.log(`   Clientes: ${proPlan.clients_limit}`);
    console.log(`   WhatsApp: ${proPlan.whatsapp_messages_limit}`);
    console.log(`   Profissionais: ${proPlan.professionals_limit}\n`);

    // 2. Verificar se precisa atualizar
    const needsUpdate = proPlan.professionals_limit !== 10;

    if (needsUpdate) {
      console.log('⚠️  Limite de profissionais incorreto, atualizando...');
      
      await client.query(`
        UPDATE plans
        SET 
          professionals_limit = 10,
          updated_at = NOW()
        WHERE code = 'PRO'
      `);

      console.log('✅ Limite de profissionais atualizado para 10\n');
    } else {
      console.log('✅ Limite de profissionais já está correto (10)\n');
    }

    // 3. Verificar todos os planos
    console.log('📋 Limites de todos os planos:');
    const allPlansResult = await client.query(`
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

    allPlansResult.rows.forEach(plan => {
      console.log(`\n   ${plan.code} (${plan.name}) - R$ ${plan.price}`);
      console.log(`   - Agendamentos: ${plan.appointments_limit}/mês`);
      console.log(`   - Serviços: ${plan.services_limit}`);
      console.log(`   - Clientes: ${plan.clients_limit}`);
      console.log(`   - WhatsApp: ${plan.whatsapp_messages_limit}/mês`);
      console.log(`   - Profissionais: ${plan.professionals_limit}`);
    });

    // 4. Verificar se há inconsistências em outros planos
    console.log('\n\n🔍 Verificando consistência dos limites:\n');
    
    const expectedLimits = {
      'FREE': { appointments: 10, services: 2, clients: 50, whatsapp: 0, professionals: 1 },
      'START': { appointments: 100, services: 10, clients: 500, whatsapp: 500, professionals: 1 },
      'PRO': { appointments: 400, services: 100, clients: 1000, whatsapp: 500, professionals: 10 },
      'SUPER_PLUS': { appointments: -1, services: -1, clients: -1, whatsapp: -1, professionals: 100 }
    };

    let hasInconsistencies = false;

    allPlansResult.rows.forEach(plan => {
      const expected = expectedLimits[plan.code];
      if (!expected) return;

      const issues = [];
      if (plan.appointments_limit !== expected.appointments) {
        issues.push(`agendamentos: ${plan.appointments_limit} (esperado: ${expected.appointments})`);
      }
      if (plan.services_limit !== expected.services) {
        issues.push(`serviços: ${plan.services_limit} (esperado: ${expected.services})`);
      }
      if (plan.clients_limit !== expected.clients) {
        issues.push(`clientes: ${plan.clients_limit} (esperado: ${expected.clients})`);
      }
      if (plan.whatsapp_messages_limit !== expected.whatsapp) {
        issues.push(`whatsapp: ${plan.whatsapp_messages_limit} (esperado: ${expected.whatsapp})`);
      }
      if (plan.professionals_limit !== expected.professionals) {
        issues.push(`profissionais: ${plan.professionals_limit} (esperado: ${expected.professionals})`);
      }

      if (issues.length > 0) {
        hasInconsistencies = true;
        console.log(`   ⚠️  ${plan.code}:`);
        issues.forEach(issue => console.log(`      - ${issue}`));
      } else {
        console.log(`   ✅ ${plan.code}: Todos os limites corretos`);
      }
    });

    if (!hasInconsistencies) {
      console.log('\n✅ Todos os planos têm limites consistentes!');
    }

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await client.end();
  }
}

fixProPlanLimits();
