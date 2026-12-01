import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pg;

async function fixPlanSync() {
  const client = new Client({
    connectionString: process.env.DIRECT_URL
  });

  try {
    await client.connect();
    console.log('🔧 Corrigindo sincronização de plano para comercial@safetybr79.com.br\n');

    const userId = '612985af-b040-4c72-8d78-ccbe038973b1';
    const professionalId = '87aebc36-62b9-4481-bb3b-4b997b8149b2';

    // 1. Buscar assinatura ativa e plano
    console.log('📋 Buscando assinatura ativa...');
    const subResult = await client.query(`
      SELECT 
        s.id,
        s.plan_id,
        s.status,
        s.current_period_start,
        s.current_period_end,
        p.code as plan_code,
        p.name as plan_name,
        p.price,
        p.appointments_limit,
        p.services_limit,
        p.clients_limit,
        p.whatsapp_messages_limit,
        p.professionals_limit
      FROM subscriptions s
      JOIN plans p ON s.plan_id = p.id
      WHERE s.user_id = $1 AND s.status = 'active'
      ORDER BY s.created_at DESC
      LIMIT 1
    `, [userId]);

    if (subResult.rows.length === 0) {
      console.log('❌ Nenhuma assinatura ativa encontrada');
      return;
    }

    const sub = subResult.rows[0];
    console.log('✅ Assinatura encontrada:');
    console.log(`   Plano: ${sub.plan_code} (${sub.plan_name})`);
    console.log(`   Preço: R$ ${sub.price}`);
    console.log(`   Status: ${sub.status}`);
    console.log(`   Período: ${sub.current_period_start} até ${sub.current_period_end}\n`);

    // 2. Atualizar professionals.plan
    console.log('🔧 Atualizando professionals.plan...');
    const updateProfResult = await client.query(`
      UPDATE professionals
      SET plan = $1, updated_at = NOW()
      WHERE id = $2
      RETURNING id, plan
    `, [sub.plan_code.toLowerCase(), professionalId]);

    if (updateProfResult.rows.length > 0) {
      console.log(`✅ professionals.plan atualizado para: ${updateProfResult.rows[0].plan}\n`);
    }

    // 3. Verificar plan_limits atual
    console.log('📋 Verificando plan_limits...');
    const limitsResult = await client.query(`
      SELECT 
        id,
        plan_id,
        appointments_limit,
        appointments_used,
        services_limit,
        services_used,
        clients_limit,
        whatsapp_messages_limit,
        whatsapp_messages_used,
        current_period_start,
        current_period_end
      FROM plan_limits
      WHERE user_id = $1
      ORDER BY created_at DESC
      LIMIT 1
    `, [userId]);

    if (limitsResult.rows.length === 0) {
      // Criar plan_limits se não existir
      console.log('⚠️  plan_limits não existe, criando...');
      
      const { count: servicesCount } = await client.query(`
        SELECT COUNT(*) as count FROM services WHERE professional_id = $1
      `, [professionalId]);
      
      const { count: clientsCount } = await client.query(`
        SELECT COUNT(*) as count FROM clients WHERE user_id = $1
      `, [userId]);

      const insertResult = await client.query(`
        INSERT INTO plan_limits (
          user_id,
          plan_id,
          appointments_limit,
          appointments_used,
          services_limit,
          services_used,
          clients_limit,
          whatsapp_messages_limit,
          whatsapp_messages_used,
          current_period_start,
          current_period_end,
          created_at,
          updated_at
        ) VALUES ($1, $2, $3, 0, $4, $5, $6, $7, 0, $8, $9, NOW(), NOW())
        RETURNING id
      `, [
        userId,
        sub.plan_id,
        sub.appointments_limit,
        sub.services_limit,
        servicesCount.rows[0].count || 0,
        sub.clients_limit,
        sub.whatsapp_messages_limit,
        sub.current_period_start,
        sub.current_period_end
      ]);

      console.log(`✅ plan_limits criado com ID: ${insertResult.rows[0].id}\n`);
    } else {
      const limits = limitsResult.rows[0];
      console.log('✅ plan_limits encontrado:');
      console.log(`   Plan ID: ${limits.plan_id}`);
      console.log(`   Agendamentos: ${limits.appointments_used}/${limits.appointments_limit}`);
      console.log(`   Serviços: ${limits.services_used || 0}/${limits.services_limit}`);
      console.log(`   Mensagens WhatsApp: ${limits.whatsapp_messages_used}/${limits.whatsapp_messages_limit}`);
      console.log(`   Período: ${limits.current_period_start} até ${limits.current_period_end}\n`);

      // Verificar se plan_id está correto
      if (limits.plan_id !== sub.plan_id) {
        console.log(`⚠️  plan_limits.plan_id (${limits.plan_id}) diferente de subscription.plan_id (${sub.plan_id})`);
        console.log('🔧 Atualizando plan_limits...');
        
        await client.query(`
          UPDATE plan_limits
          SET 
            plan_id = $1,
            appointments_limit = $2,
            services_limit = $3,
            clients_limit = $4,
            whatsapp_messages_limit = $5,
            current_period_start = $6,
            current_period_end = $7,
            updated_at = NOW()
          WHERE id = $8
        `, [
          sub.plan_id,
          sub.appointments_limit,
          sub.services_limit,
          sub.clients_limit,
          sub.whatsapp_messages_limit,
          sub.current_period_start,
          sub.current_period_end,
          limits.id
        ]);

        console.log('✅ plan_limits atualizado com limites do plano Pro\n');
      } else {
        console.log('✅ plan_limits.plan_id já está correto\n');
      }
    }

    // 4. Verificação final
    console.log('🔍 Verificação Final:\n');
    
    const finalCheck = await client.query(`
      SELECT 
        p.id as prof_id,
        p.plan as prof_plan,
        p.role,
        s.plan_id as sub_plan_id,
        pl_plan.code as sub_plan_code,
        pl.plan_id as limits_plan_id,
        lim_plan.code as limits_plan_code,
        pl.appointments_limit,
        pl.services_limit,
        pl.whatsapp_messages_limit,
        lim_plan.professionals_limit
      FROM professionals p
      LEFT JOIN subscriptions s ON p.user_id = s.user_id AND s.status = 'active'
      LEFT JOIN plans pl_plan ON s.plan_id = pl_plan.id
      LEFT JOIN plan_limits pl ON p.user_id = pl.user_id
      LEFT JOIN plans lim_plan ON pl.plan_id = lim_plan.id
      WHERE p.id = $1
      ORDER BY s.created_at DESC, pl.created_at DESC
      LIMIT 1
    `, [professionalId]);

    if (finalCheck.rows.length > 0) {
      const check = finalCheck.rows[0];
      console.log('📊 Estado Final:');
      console.log(`   professionals.plan: ${check.prof_plan}`);
      console.log(`   professionals.role: ${check.role}`);
      console.log(`   subscriptions.plan_id → plans.code: ${check.sub_plan_code}`);
      console.log(`   plan_limits.plan_id → plans.code: ${check.limits_plan_code}`);
      console.log(`\n📋 Limites do Plano Pro:`);
      console.log(`   Agendamentos: ${check.appointments_limit}/mês`);
      console.log(`   Serviços: ${check.services_limit}`);
      console.log(`   Mensagens WhatsApp: ${check.whatsapp_messages_limit}/mês`);
      console.log(`   Profissionais: ${check.professionals_limit}`);

      // Verificar se tudo está sincronizado
      const allSynced = 
        check.prof_plan === check.sub_plan_code.toLowerCase() &&
        check.sub_plan_code === check.limits_plan_code;

      if (allSynced) {
        console.log('\n✅ SUCESSO: Todos os planos estão sincronizados!');
      } else {
        console.log('\n⚠️  ATENÇÃO: Ainda há divergências:');
        if (check.prof_plan !== check.sub_plan_code.toLowerCase()) {
          console.log(`   - professionals.plan (${check.prof_plan}) != subscription plan (${check.sub_plan_code.toLowerCase()})`);
        }
        if (check.sub_plan_code !== check.limits_plan_code) {
          console.log(`   - subscription plan (${check.sub_plan_code}) != plan_limits plan (${check.limits_plan_code})`);
        }
      }
    }

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await client.end();
  }
}

fixPlanSync();
