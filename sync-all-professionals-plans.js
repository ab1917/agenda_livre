import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pg;

async function syncAllProfessionalPlans() {
  const client = new Client({
    connectionString: process.env.DIRECT_URL
  });

  try {
    await client.connect();
    console.log('🔧 Sincronizando planos de todos os profissionais\n');

    // 1. Buscar todos os usuários com divergências
    const divergencesResult = await client.query(`
      SELECT 
        u.id as user_id,
        u.email,
        p.id as professional_id,
        p.plan as prof_plan,
        pl.code as subscription_plan,
        s.plan_id as subscription_plan_id,
        s.current_period_end
      FROM auth.users u
      LEFT JOIN professionals p ON u.id = p.user_id
      LEFT JOIN subscriptions s ON u.id = s.user_id AND s.status = 'active'
      LEFT JOIN plans pl ON s.plan_id = pl.id
      WHERE p.id IS NOT NULL 
        AND s.id IS NOT NULL
        AND (p.plan != LOWER(pl.code) OR p.plan IS NULL)
    `);

    console.log(`📋 Encontradas ${divergencesResult.rows.length} divergências:\n`);

    if (divergencesResult.rows.length === 0) {
      console.log('✅ Todos os profissionais já estão sincronizados!');
      return;
    }

    // 2. Corrigir cada divergência
    for (const row of divergencesResult.rows) {
      console.log(`🔧 Corrigindo ${row.email}:`);
      console.log(`   Professional Plan: ${row.prof_plan || 'NULL'} → ${row.subscription_plan.toLowerCase()}`);
      
      // Atualizar professionals.plan
      await client.query(`
        UPDATE professionals
        SET 
          plan = $1,
          plan_expires_at = $2,
          updated_at = NOW()
        WHERE id = $3
      `, [row.subscription_plan.toLowerCase(), row.current_period_end, row.professional_id]);

      // Verificar/criar plan_limits
      const limitsCheck = await client.query(`
        SELECT id, plan_id
        FROM plan_limits
        WHERE user_id = $1
        ORDER BY created_at DESC
        LIMIT 1
      `, [row.user_id]);

      if (limitsCheck.rows.length === 0) {
        console.log('   ⚠️  plan_limits não existe, criando...');
        
        // Buscar limites do plano
        const planLimits = await client.query(`
          SELECT 
            appointments_limit,
            services_limit,
            clients_limit,
            whatsapp_messages_limit
          FROM plans
          WHERE id = $1
        `, [row.subscription_plan_id]);

        if (planLimits.rows.length > 0) {
          const limits = planLimits.rows[0];
          
          // Buscar contagens atuais
          const servicesCount = await client.query(`
            SELECT COUNT(*) as count FROM services WHERE professional_id = $1
          `, [row.professional_id]);
          
          const clientsCount = await client.query(`
            SELECT COUNT(*) as count FROM clients WHERE user_id = $1
          `, [row.user_id]);

          // Buscar período da assinatura
          const subPeriod = await client.query(`
            SELECT current_period_start, current_period_end
            FROM subscriptions
            WHERE user_id = $1 AND status = 'active'
            ORDER BY created_at DESC
            LIMIT 1
          `, [row.user_id]);

          if (subPeriod.rows.length > 0) {
            await client.query(`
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
            `, [
              row.user_id,
              row.subscription_plan_id,
              limits.appointments_limit,
              limits.services_limit,
              servicesCount.rows[0].count || 0,
              limits.clients_limit,
              limits.whatsapp_messages_limit,
              subPeriod.rows[0].current_period_start,
              subPeriod.rows[0].current_period_end
            ]);

            console.log('   ✅ plan_limits criado');
          }
        }
      } else if (limitsCheck.rows[0].plan_id !== row.subscription_plan_id) {
        console.log('   ⚠️  plan_limits.plan_id divergente, atualizando...');
        
        // Buscar limites do plano correto
        const planLimits = await client.query(`
          SELECT 
            appointments_limit,
            services_limit,
            clients_limit,
            whatsapp_messages_limit
          FROM plans
          WHERE id = $1
        `, [row.subscription_plan_id]);

        if (planLimits.rows.length > 0) {
          const limits = planLimits.rows[0];
          
          await client.query(`
            UPDATE plan_limits
            SET 
              plan_id = $1,
              appointments_limit = $2,
              services_limit = $3,
              clients_limit = $4,
              whatsapp_messages_limit = $5,
              updated_at = NOW()
            WHERE id = $6
          `, [
            row.subscription_plan_id,
            limits.appointments_limit,
            limits.services_limit,
            limits.clients_limit,
            limits.whatsapp_messages_limit,
            limitsCheck.rows[0].id
          ]);

          console.log('   ✅ plan_limits atualizado');
        }
      }

      console.log(`   ✅ ${row.email} sincronizado\n`);
    }

    // 3. Verificação final
    console.log('📊 Verificação Final:\n');
    const finalCheck = await client.query(`
      SELECT 
        u.email,
        p.plan as prof_plan,
        pl.code as subscription_plan,
        s.status
      FROM auth.users u
      LEFT JOIN professionals p ON u.id = p.user_id
      LEFT JOIN subscriptions s ON u.id = s.user_id AND s.status = 'active'
      LEFT JOIN plans pl ON s.plan_id = pl.id
      WHERE p.id IS NOT NULL AND s.id IS NOT NULL
      ORDER BY u.email
    `);

    let allSynced = true;
    finalCheck.rows.forEach(row => {
      const synced = row.prof_plan === row.subscription_plan?.toLowerCase();
      if (!synced) {
        allSynced = false;
        console.log(`   ❌ ${row.email}: prof=${row.prof_plan}, sub=${row.subscription_plan}`);
      }
    });

    if (allSynced) {
      console.log('   ✅ Todos os profissionais estão sincronizados!');
    }

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await client.end();
  }
}

syncAllProfessionalPlans();
