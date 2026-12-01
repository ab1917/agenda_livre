import pg from 'pg';
import { readFileSync } from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pg;

async function applyAutoSyncTrigger() {
  const client = new Client({
    connectionString: process.env.DIRECT_URL
  });

  try {
    await client.connect();
    console.log('🔧 Aplicando trigger de sincronização automática\n');

    // Ler o arquivo SQL
    const sql = readFileSync('migrations/004_auto_sync_professional_plan.sql', 'utf8');

    // Executar a migration
    console.log('📋 Executando migration...');
    await client.query(sql);
    console.log('✅ Trigger criada com sucesso!\n');

    // Testar a trigger com uma atualização simulada
    console.log('🧪 Testando trigger...');
    
    // Buscar uma assinatura ativa para testar
    const testResult = await client.query(`
      SELECT 
        s.id,
        s.user_id,
        s.plan_id,
        p.plan as current_prof_plan,
        pl.code as subscription_plan
      FROM subscriptions s
      JOIN professionals p ON s.user_id = p.user_id
      JOIN plans pl ON s.plan_id = pl.id
      WHERE s.status = 'active'
      LIMIT 1
    `);

    if (testResult.rows.length > 0) {
      const test = testResult.rows[0];
      console.log(`   Testando com usuário: ${test.user_id}`);
      console.log(`   Plano atual: ${test.current_prof_plan}`);
      console.log(`   Plano da assinatura: ${test.subscription_plan}`);

      // Forçar um update para disparar a trigger
      await client.query(`
        UPDATE subscriptions
        SET updated_at = NOW()
        WHERE id = $1
      `, [test.id]);

      // Verificar se o plano foi sincronizado
      const verifyResult = await client.query(`
        SELECT plan
        FROM professionals
        WHERE user_id = $1
      `, [test.user_id]);

      if (verifyResult.rows.length > 0) {
        const newPlan = verifyResult.rows[0].plan;
        const expectedPlan = test.subscription_plan.toLowerCase();
        
        if (newPlan === expectedPlan) {
          console.log(`   ✅ Trigger funcionando! Plano sincronizado: ${newPlan}`);
        } else {
          console.log(`   ⚠️  Plano não sincronizado: ${newPlan} (esperado: ${expectedPlan})`);
        }
      }
    }

    console.log('\n✅ Migration aplicada com sucesso!');
    console.log('📋 A partir de agora, mudanças em subscriptions sincronizarão automaticamente professionals.plan');

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await client.end();
  }
}

applyAutoSyncTrigger();
