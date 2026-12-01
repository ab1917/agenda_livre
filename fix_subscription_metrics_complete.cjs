const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
  connectionString: process.env.DIRECT_URL
});

async function fixSubscriptionMetrics() {
  console.log('🔧 Iniciando correção completa de métricas de subscription e dashboard...\n');
  
  try {
    await client.connect();
    console.log('✅ Conectado ao banco de dados\n');
    
    // 1. Primeiro, vamos encontrar todos os usuários
    console.log('👥 Buscando usuários...');
    const usersResult = await client.query(`
      SELECT au.id, au.email, au.created_at,
             u.name
      FROM auth.users au
      LEFT JOIN users u ON au.id = u.id
      ORDER BY au.created_at DESC 
      LIMIT 10
    `);
    
    console.log('Usuários encontrados:');
    usersResult.rows.forEach(user => {
      console.log(`- ${user.name || 'Sem nome'} (${user.email}) - ID: ${user.id}`);
    });
    
    // 2. Procurar especificamente por Abraão Silva
    const abraaoResult = await client.query(`
      SELECT au.id, au.email, au.created_at,
             u.name
      FROM auth.users au
      LEFT JOIN users u ON au.id = u.id
      WHERE u.name ILIKE '%abraao%' OR au.email ILIKE '%abraao%' OR au.email = 'verseofthesoul@gmail.com'
      LIMIT 1
    `);
    
    let targetUser;
    if (abraaoResult.rows.length > 0) {
      targetUser = abraaoResult.rows[0];
      console.log(`\n🎯 Usuário Abraão Silva encontrado: ${targetUser.name} (${targetUser.email})`);
    } else {
      // Usar primeiro usuário como fallback
      targetUser = usersResult.rows[0];
      console.log(`\n🎯 Usando primeiro usuário: ${targetUser.name || 'Sem nome'} (${targetUser.email})`);
    }
    
    const userId = targetUser.id;
    
    // 3. Verificar dados atuais da subscription
    console.log('\n📋 Analisando dados da subscription...');
    const subscriptionResult = await client.query(`
      SELECT * FROM subscriptions WHERE user_id = $1
    `, [userId]);
    
    if (subscriptionResult.rows.length === 0) {
      console.log('❌ Nenhuma subscription encontrada para este usuário');
      return;
    }
    
    const subscription = subscriptionResult.rows[0];
    console.log('Status:', subscription.status);
    console.log('Plan ID:', subscription.plan_id);
    console.log('Current Period Start:', subscription.current_period_start);
    console.log('Current Period End:', subscription.current_period_end);
    
    // 4. Verificar dados do plano
    console.log('\n💰 Dados do plano...');
    const planResult = await client.query(`
      SELECT * FROM plans WHERE id = $1
    `, [subscription.plan_id]);
    
    const plan = planResult.rows[0];
    console.log('Nome do plano:', plan?.name);
    console.log('Limite de agendamentos:', plan?.appointments_limit);
    console.log('Limite de WhatsApp:', plan?.whatsapp_limit);
    
    // 5. Contar agendamentos reais no período atual
    const currentPeriodStart = subscription.current_period_start;
    const currentPeriodEnd = subscription.current_period_end;
    
    console.log('\n📅 Contando dados reais no período atual...');
    console.log('Período:', currentPeriodStart, 'até', currentPeriodEnd);
    
    const appointmentsResult = await client.query(`
      SELECT COUNT(*) as count 
      FROM appointments 
      WHERE professional_id = $1 
      AND created_at >= $2 
      AND created_at <= $3
    `, [userId, currentPeriodStart, currentPeriodEnd]);
    
    const realAppointments = parseInt(appointmentsResult.rows[0].count);
    console.log('Agendamentos reais no período:', realAppointments);
    
    // 6. Contar mensagens WhatsApp reais no período atual
    const whatsappResult = await client.query(`
      SELECT COUNT(*) as count 
      FROM whatsapp_interactions 
      WHERE user_id = $1 
      AND created_at >= $2 
      AND created_at <= $3
    `, [userId, currentPeriodStart, currentPeriodEnd]);
    
    const realWhatsApp = parseInt(whatsappResult.rows[0].count);
    console.log('Mensagens WhatsApp reais no período:', realWhatsApp);
    
    // 7. Verificar plan_limits atual
    console.log('\n📊 Verificando plan_limits...');
    const planLimitsResult = await client.query(`
      SELECT * FROM plan_limits 
      WHERE user_id = $1 
      ORDER BY created_at DESC 
      LIMIT 5
    `);
    
    console.log('Plan limits encontrados:', planLimitsResult.rows.length);
    planLimitsResult.rows.forEach((limit, index) => {
      console.log(`${index + 1}. Período: ${limit.current_period_start} até ${limit.current_period_end}`);
      console.log(`   Agendamentos: ${limit.appointments_used}/${limit.appointments_limit}`);
      console.log(`   WhatsApp: ${limit.whatsapp_messages_used}/${limit.whatsapp_messages_limit}`);
      console.log(`   Criado em: ${limit.created_at}`);
    });
    
    // 8. Encontrar ou criar plan_limits para o período atual
    const currentPlanLimitResult = await client.query(`
      SELECT * FROM plan_limits 
      WHERE user_id = $1 
      AND current_period_start = $2 
      AND current_period_end = $3
    `, [userId, currentPeriodStart, currentPeriodEnd]);
    
    let currentPlanLimit;
    
    if (currentPlanLimitResult.rows.length === 0) {
      console.log('\n🆕 Criando plan_limits para o período atual...');
      
      const insertResult = await client.query(`
        INSERT INTO plan_limits (
          user_id, 
          current_period_start, 
          current_period_end,
          appointments_limit,
          appointments_used,
          whatsapp_messages_limit,
          whatsapp_messages_used,
          created_at,
          updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
        RETURNING *
      `, [
        userId,
        currentPeriodStart,
        currentPeriodEnd,
        plan?.appointments_limit || 100,
        realAppointments,
        plan?.whatsapp_limit || 1000,
        realWhatsApp
      ]);
      
      currentPlanLimit = insertResult.rows[0];
      console.log('✅ Plan limits criado com dados reais');
    } else {
      currentPlanLimit = currentPlanLimitResult.rows[0];
      console.log('\n🔄 Atualizando plan_limits existente...');
      
      await client.query(`
        UPDATE plan_limits 
        SET 
          appointments_used = $1,
          whatsapp_messages_used = $2,
          appointments_limit = $3,
          whatsapp_messages_limit = $4,
          updated_at = NOW()
        WHERE id = $5
      `, [
        realAppointments,
        realWhatsApp,
        plan?.appointments_limit || 100,
        plan?.whatsapp_limit || 1000,
        currentPlanLimit.id
      ]);
      
      console.log('✅ Plan limits atualizado com dados reais');
    }
    
    // 9. Calcular próxima data de cobrança
    const currentPeriodEndDate = new Date(currentPeriodEnd);
    const nextBillingDate = new Date(currentPeriodEndDate);
    nextBillingDate.setDate(nextBillingDate.getDate() + 1);
    
    const today = new Date();
    const daysRemaining = Math.ceil((currentPeriodEndDate - today) / (1000 * 60 * 60 * 24));
    
    console.log('\n📅 Datas calculadas:');
    console.log('Fim do período atual:', currentPeriodEndDate.toLocaleDateString('pt-BR'));
    console.log('Próxima cobrança:', nextBillingDate.toLocaleDateString('pt-BR'));
    console.log('Dias restantes no ciclo:', daysRemaining);
    
    // 10. Verificar se há inconsistências em outros plan_limits
    console.log('\n🔍 Verificando inconsistências em outros períodos...');
    
    const allPlanLimitsResult = await client.query(`
      SELECT * FROM plan_limits 
      WHERE user_id = $1 
      ORDER BY current_period_start DESC
    `, [userId]);
    
    for (const planLimit of allPlanLimitsResult.rows) {
      const periodStart = planLimit.current_period_start;
      const periodEnd = planLimit.current_period_end;
      
      // Contar agendamentos reais neste período
      const periodAppointmentsResult = await client.query(`
        SELECT COUNT(*) as count 
        FROM appointments 
        WHERE professional_id = $1 
        AND created_at >= $2 
        AND created_at <= $3
      `, [userId, periodStart, periodEnd]);
      
      const periodRealAppointments = parseInt(periodAppointmentsResult.rows[0].count);
      
      // Contar WhatsApp reais neste período
      const periodWhatsAppResult = await client.query(`
        SELECT COUNT(*) as count 
        FROM whatsapp_interactions 
        WHERE user_id = $1 
        AND created_at >= $2 
        AND created_at <= $3
      `, [userId, periodStart, periodEnd]);
      
      const periodRealWhatsApp = parseInt(periodWhatsAppResult.rows[0].count);
      
      // Verificar se precisa atualizar
      if (planLimit.appointments_used !== periodRealAppointments || 
          planLimit.whatsapp_messages_used !== periodRealWhatsApp) {
        
        console.log(`🔄 Corrigindo período ${periodStart} até ${periodEnd}:`);
        console.log(`   Agendamentos: ${planLimit.appointments_used} → ${periodRealAppointments}`);
        console.log(`   WhatsApp: ${planLimit.whatsapp_messages_used} → ${periodRealWhatsApp}`);
        
        await client.query(`
          UPDATE plan_limits 
          SET 
            appointments_used = $1,
            whatsapp_messages_used = $2,
            updated_at = NOW()
          WHERE id = $3
        `, [periodRealAppointments, periodRealWhatsApp, planLimit.id]);
      }
    }
    
    // 11. Resumo final
    console.log('\n📊 RESUMO FINAL:');
    console.log('================');
    console.log(`👤 Usuário: ${targetUser.name} (${targetUser.email})`);
    console.log(`📋 Plano: ${plan?.name} (${subscription.status})`);
    console.log(`📅 Período atual: ${currentPeriodStart} até ${currentPeriodEnd}`);
    console.log(`📅 Próxima cobrança: ${nextBillingDate.toLocaleDateString('pt-BR')}`);
    console.log(`⏰ Dias restantes: ${daysRemaining}`);
    console.log(`📞 Agendamentos: ${realAppointments}/${plan?.appointments_limit || 100}`);
    console.log(`📱 WhatsApp: ${realWhatsApp}/${plan?.whatsapp_limit || 1000}`);
    
    const appointmentPercentage = ((realAppointments / (plan?.appointments_limit || 100)) * 100).toFixed(1);
    const whatsappPercentage = ((realWhatsApp / (plan?.whatsapp_limit || 1000)) * 100).toFixed(1);
    
    console.log(`📊 Uso de agendamentos: ${appointmentPercentage}%`);
    console.log(`📊 Uso de WhatsApp: ${whatsappPercentage}%`);
    
    console.log('\n✅ Correção de métricas concluída com sucesso!');
    
  } catch (error) {
    console.error('❌ Erro na correção:', error);
  } finally {
    await client.end();
  }
}

fixSubscriptionMetrics();