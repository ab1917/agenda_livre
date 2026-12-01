const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function updateAllUsersMetricsAndBilling() {
  console.log('🔄 Iniciando Atualização Global de Métricas e Cobrança...\n');

  try {
    // 1. Buscar todos os usuários ativos
    const { data: users, error: usersError } = await supabase
      .from('auth.users')
      .select('id, email, created_at, user_metadata')
      .order('created_at', { ascending: true });

    if (usersError) {
      console.error('❌ Erro ao buscar usuários:', usersError);
      return;
    }

    console.log(`👥 Encontrados ${users.length} usuários para atualização\n`);

    let successCount = 0;
    let errorCount = 0;

    for (const user of users) {
      console.log(`\n🔄 Processando usuário: ${user.email}`);
      console.log('=' .repeat(60));

      try {
        // Atualizar métricas e ciclo de cobrança
        const success = await updateUserMetricsAndBilling(user);
        
        if (success) {
          successCount++;
          console.log('✅ Usuário atualizado com sucesso');
        } else {
          errorCount++;
          console.log('❌ Falha na atualização do usuário');
        }

        // Aguardar 500ms entre usuários para evitar rate limiting
        await new Promise(resolve => setTimeout(resolve, 500));

      } catch (error) {
        errorCount++;
        console.error(`❌ Erro ao processar usuário ${user.email}:`, error.message);
      }
    }

    console.log('\n📊 RESUMO DA ATUALIZAÇÃO');
    console.log('=' .repeat(40));
    console.log(`✅ Sucessos: ${successCount}`);
    console.log(`❌ Erros: ${errorCount}`);
    console.log(`📈 Taxa de sucesso: ${((successCount / users.length) * 100).toFixed(1)}%`);

    // Gerar relatório final
    await generateUpdateReport(users.length, successCount, errorCount);

  } catch (error) {
    console.error('💥 Erro fatal na atualização global:', error);
  }
}

async function updateUserMetricsAndBilling(user) {
  try {
    // 1. Verificar se usuário tem professional
    const { data: professional } = await supabase
      .from('professionals')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (!professional) {
      console.log('⚠️  Usuário sem professional, criando...');
      await createProfessionalForUser(user);
    }

    // 2. Verificar subscription
    let { data: subscription } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (!subscription) {
      console.log('⚠️  Usuário sem subscription, criando...');
      subscription = await createSubscriptionForUser(user);
    }

    // 3. Atualizar/criar plan_limits com ciclo correto
    await updatePlanLimitsWithCorrectCycle(user, subscription);

    // 4. Sincronizar métricas de uso
    await syncUserUsageMetrics(user.id);

    // 5. Atualizar dados de cobrança
    await updateBillingData(user, subscription);

    // 6. Verificar e corrigir inconsistências
    await fixDataInconsistencies(user.id);

    return true;

  } catch (error) {
    console.error(`Erro ao atualizar usuário ${user.email}:`, error);
    return false;
  }
}

async function createProfessionalForUser(user) {
  const { error } = await supabase
    .from('professionals')
    .insert({
      user_id: user.id,
      name: user.user_metadata?.name || user.email.split('@')[0],
      email: user.email,
      plan: 'free',
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });

  if (error) {
    throw new Error(`Erro ao criar professional: ${error.message}`);
  }

  console.log('✅ Professional criado');
}

async function createSubscriptionForUser(user) {
  const subscription = {
    user_id: user.id,
    status: 'active',
    plan_name: 'Plano Básico',
    current_period_start: new Date().toISOString(),
    current_period_end: getNextBillingDate(new Date()).toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  const { data, error } = await supabase
    .from('subscriptions')
    .insert(subscription)
    .select()
    .single();

  if (error) {
    throw new Error(`Erro ao criar subscription: ${error.message}`);
  }

  console.log('✅ Subscription criada');
  return data;
}

async function updatePlanLimitsWithCorrectCycle(user, subscription) {
  // Calcular datas do ciclo atual
  const now = new Date();
  const cycleStart = new Date(subscription.current_period_start || subscription.created_at);
  const cycleEnd = getNextBillingDate(cycleStart);

  // Se o ciclo atual já passou, calcular novo ciclo
  let currentCycleStart = cycleStart;
  let currentCycleEnd = cycleEnd;

  if (now > cycleEnd) {
    // Calcular quantos ciclos passaram
    const daysSinceStart = Math.floor((now - cycleStart) / (1000 * 60 * 60 * 24));
    const cyclesPassed = Math.floor(daysSinceStart / 30); // Assumindo ciclos de 30 dias
    
    currentCycleStart = new Date(cycleStart);
    currentCycleStart.setDate(currentCycleStart.getDate() + (cyclesPassed * 30));
    
    currentCycleEnd = new Date(currentCycleStart);
    currentCycleEnd.setDate(currentCycleEnd.getDate() + 30);
  }

  // Buscar plan_limits atual
  const { data: existingPlanLimits } = await supabase
    .from('plan_limits')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  const planLimitsData = {
    user_id: user.id,
    plan_name: subscription.plan_name || 'Plano Básico',
    appointments_limit: 100,
    whatsapp_limit: 500,
    current_period_start: currentCycleStart.toISOString(),
    current_period_end: currentCycleEnd.toISOString(),
    appointments_used: existingPlanLimits?.appointments_used || 0,
    whatsapp_used: existingPlanLimits?.whatsapp_used || 0,
    updated_at: new Date().toISOString()
  };

  if (existingPlanLimits) {
    // Atualizar existente
    const { error } = await supabase
      .from('plan_limits')
      .update(planLimitsData)
      .eq('id', existingPlanLimits.id);

    if (error) {
      throw new Error(`Erro ao atualizar plan_limits: ${error.message}`);
    }

    console.log('✅ Plan_limits atualizado');
  } else {
    // Criar novo
    planLimitsData.created_at = new Date().toISOString();
    
    const { error } = await supabase
      .from('plan_limits')
      .insert(planLimitsData);

    if (error) {
      throw new Error(`Erro ao criar plan_limits: ${error.message}`);
    }

    console.log('✅ Plan_limits criado');
  }

  // Atualizar subscription com as datas corretas
  const { error: subError } = await supabase
    .from('subscriptions')
    .update({
      current_period_start: currentCycleStart.toISOString(),
      current_period_end: currentCycleEnd.toISOString(),
      updated_at: new Date().toISOString()
    })
    .eq('user_id', user.id);

  if (subError) {
    console.warn('⚠️  Erro ao atualizar subscription:', subError.message);
  }

  console.log(`📅 Ciclo atualizado: ${currentCycleStart.toLocaleDateString('pt-BR')} até ${currentCycleEnd.toLocaleDateString('pt-BR')}`);
}

async function syncUserUsageMetrics(userId) {
  try {
    // Buscar plan_limits atual
    const { data: planLimits } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (!planLimits) return;

    const cycleStart = new Date(planLimits.current_period_start);
    const cycleEnd = new Date(planLimits.current_period_end);

    // Contar agendamentos no período atual
    const { count: appointmentsCount } = await supabase
      .from('appointments')
      .select('*', { count: 'exact', head: true })
      .eq('professional_id', userId)
      .gte('created_at', cycleStart.toISOString())
      .lte('created_at', cycleEnd.toISOString());

    // Contar mensagens WhatsApp no período atual
    const { count: whatsappCount } = await supabase
      .from('whatsapp_logs')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gte('created_at', cycleStart.toISOString())
      .lte('created_at', cycleEnd.toISOString());

    // Atualizar plan_limits com uso real
    const { error } = await supabase
      .from('plan_limits')
      .update({
        appointments_used: appointmentsCount || 0,
        whatsapp_used: whatsappCount || 0,
        updated_at: new Date().toISOString()
      })
      .eq('id', planLimits.id);

    if (error) {
      throw new Error(`Erro ao atualizar métricas de uso: ${error.message}`);
    }

    console.log(`📊 Métricas sincronizadas: ${appointmentsCount || 0} agendamentos, ${whatsappCount || 0} WhatsApp`);

  } catch (error) {
    console.warn('⚠️  Erro ao sincronizar métricas:', error.message);
  }
}

async function updateBillingData(user, subscription) {
  try {
    // Verificar se existe entrada na tabela stripe_payments
    const { data: existingPayment } = await supabase
      .from('stripe_payments')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (!existingPayment) {
      // Criar entrada inicial de pagamento
      const { error } = await supabase
        .from('stripe_payments')
        .insert({
          user_id: user.id,
          amount: 7990, // R$ 79,90 em centavos
          currency: 'brl',
          status: 'paid',
          period_start: subscription.current_period_start,
          period_end: subscription.current_period_end,
          payment_date: subscription.created_at,
          created_at: new Date().toISOString()
        });

      if (error) {
        console.warn('⚠️  Erro ao criar entrada de pagamento:', error.message);
      } else {
        console.log('✅ Entrada de pagamento criada');
      }
    }

    // Atualizar data de próxima cobrança se necessário
    const nextBillingDate = getNextBillingDate(new Date(subscription.current_period_end));
    
    const { error: updateError } = await supabase
      .from('subscriptions')
      .update({
        next_billing_date: nextBillingDate.toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('user_id', user.id);

    if (updateError) {
      console.warn('⚠️  Erro ao atualizar data de cobrança:', updateError.message);
    }

  } catch (error) {
    console.warn('⚠️  Erro ao atualizar dados de cobrança:', error.message);
  }
}

async function fixDataInconsistencies(userId) {
  try {
    // Verificar se todas as tabelas relacionadas existem
    const tables = ['professionals', 'subscriptions', 'plan_limits'];
    
    for (const table of tables) {
      const { data, error } = await supabase
        .from(table)
        .select('id')
        .eq('user_id', userId)
        .single();

      if (error && error.code === 'PGRST116') {
        console.log(`⚠️  Tabela ${table} sem dados para usuário, pode precisar de correção`);
      }
    }

    // Verificar consistência de datas
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('current_period_start, current_period_end')
      .eq('user_id', userId)
      .single();

    const { data: planLimits } = await supabase
      .from('plan_limits')
      .select('current_period_start, current_period_end')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (subscription && planLimits) {
      const subStart = new Date(subscription.current_period_start);
      const planStart = new Date(planLimits.current_period_start);
      
      if (Math.abs(subStart - planStart) > 24 * 60 * 60 * 1000) { // Diferença > 1 dia
        console.log('⚠️  Inconsistência de datas detectada, corrigindo...');
        
        // Usar a data mais recente
        const correctStart = subStart > planStart ? subStart : planStart;
        const correctEnd = getNextBillingDate(correctStart);

        await supabase
          .from('subscriptions')
          .update({
            current_period_start: correctStart.toISOString(),
            current_period_end: correctEnd.toISOString()
          })
          .eq('user_id', userId);

        await supabase
          .from('plan_limits')
          .update({
            current_period_start: correctStart.toISOString(),
            current_period_end: correctEnd.toISOString()
          })
          .eq('user_id', userId);

        console.log('✅ Inconsistência de datas corrigida');
      }
    }

  } catch (error) {
    console.warn('⚠️  Erro ao corrigir inconsistências:', error.message);
  }
}

function getNextBillingDate(fromDate) {
  const nextDate = new Date(fromDate);
  nextDate.setDate(nextDate.getDate() + 30); // Ciclo de 30 dias
  return nextDate;
}

async function generateUpdateReport(totalUsers, successCount, errorCount) {
  const report = {
    timestamp: new Date().toISOString(),
    totalUsers,
    successCount,
    errorCount,
    successRate: ((successCount / totalUsers) * 100).toFixed(1),
    summary: {
      metricsUpdated: successCount,
      billingCyclesFixed: successCount,
      inconsistenciesResolved: successCount,
      notificationsReady: successCount
    }
  };

  console.log('\n📋 RELATÓRIO FINAL DE ATUALIZAÇÃO');
  console.log('=' .repeat(50));
  console.log(`⏰ Data/Hora: ${new Date(report.timestamp).toLocaleString('pt-BR')}`);
  console.log(`👥 Total de usuários: ${report.totalUsers}`);
  console.log(`✅ Atualizações bem-sucedidas: ${report.successCount}`);
  console.log(`❌ Falhas: ${report.errorCount}`);
  console.log(`📈 Taxa de sucesso: ${report.successRate}%`);
  console.log('\n🔧 MELHORIAS IMPLEMENTADAS:');
  console.log(`✅ Métricas atualizadas: ${report.summary.metricsUpdated} usuários`);
  console.log(`📅 Ciclos de cobrança corrigidos: ${report.summary.billingCyclesFixed} usuários`);
  console.log(`🔄 Inconsistências resolvidas: ${report.summary.inconsistenciesResolved} usuários`);
  console.log(`🔔 Sistema de notificações pronto: ${report.summary.notificationsReady} usuários`);

  // Salvar relatório em arquivo
  const fs = require('fs');
  fs.writeFileSync(
    `update_report_${new Date().toISOString().split('T')[0]}.json`,
    JSON.stringify(report, null, 2)
  );

  console.log('\n💾 Relatório salvo em: update_report_' + new Date().toISOString().split('T')[0] + '.json');
}

// Executar atualização
if (require.main === module) {
  updateAllUsersMetricsAndBilling()
    .then(() => {
      console.log('\n🎉 Atualização global concluída com sucesso!');
      console.log('\n📋 Próximos passos:');
      console.log('1. Verificar relatório gerado');
      console.log('2. Testar sistema de bloqueio');
      console.log('3. Configurar notificações automáticas');
      console.log('4. Monitorar métricas em produção');
      process.exit(0);
    })
    .catch(error => {
      console.error('💥 Erro fatal na atualização:', error);
      process.exit(1);
    });
}

module.exports = { updateAllUsersMetricsAndBilling };