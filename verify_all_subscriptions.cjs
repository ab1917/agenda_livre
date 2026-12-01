const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function verifyAllSubscriptions() {
  try {
    console.log('🔍 Verificando status de todas as assinaturas...');
    console.log('=' .repeat(60));
    
    // Buscar todas as assinaturas ativas
    const { data: subscriptions, error } = await supabase
      .from('subscriptions')
      .select(`
        user_id,
        plan_id,
        status,
        stripe_customer_id,
        stripe_subscription_id,
        created_at,
        updated_at
      `)
      .eq('status', 'active')
      .order('updated_at', { ascending: false });
    
    if (error) {
      console.error('❌ Erro ao buscar assinaturas:', error);
      return;
    }
    
    if (!subscriptions || subscriptions.length === 0) {
      console.log('⚠️ Nenhuma assinatura ativa encontrada');
      return;
    }
    
    console.log(`📊 Total de assinaturas ativas: ${subscriptions.length}`);
    
    // Buscar todos os planos
    const { data: plans, error: plansError } = await supabase
      .from('plans')
      .select('id, code, name, price');
    
    if (plansError) {
      console.error('❌ Erro ao buscar planos:', plansError);
      return;
    }
    
    // Criar mapa de planos
    const planMap = {};
    plans.forEach(plan => {
      planMap[plan.id] = plan;
    });
    
    // Agrupar por plano
    const planCounts = {};
    const userDetails = [];
    
    for (const subscription of subscriptions) {
      const plan = planMap[subscription.plan_id];
      const planCode = plan?.code || 'UNKNOWN';
      
      if (!planCounts[planCode]) {
        planCounts[planCode] = 0;
      }
      planCounts[planCode]++;
      
      // Buscar dados do usuário
      const { data: user, error: userError } = await supabase
        .from('users')
        .select('email, name')
        .eq('id', subscription.user_id)
        .single();
      
      if (!userError && user) {
        userDetails.push({
          email: user.email,
          name: user.name,
          plan: planCode,
          planName: plan?.name || 'Unknown',
          price: plan?.price || 0,
          stripeCustomer: subscription.stripe_customer_id,
          stripeSubscription: subscription.stripe_subscription_id,
          updatedAt: subscription.updated_at
        });
      }
    }
    
    console.log('\n📊 Distribuição por planos:');
    Object.entries(planCounts).forEach(([planCode, count]) => {
      const plan = plans.find(p => p.code === planCode);
      console.log(`   ${planCode}: ${count} usuário(s) - ${plan?.name || 'Unknown'} (R$ ${plan?.price || 0})`);
    });
    
    console.log('\n👥 Detalhes dos usuários:');
    userDetails.forEach((user, index) => {
      console.log(`\n${index + 1}. ${user.email}`);
      console.log(`   - Nome: ${user.name}`);
      console.log(`   - Plano: ${user.plan} (${user.planName}) - R$ ${user.price}`);
      console.log(`   - Stripe Customer: ${user.stripeCustomer || 'N/A'}`);
      console.log(`   - Stripe Subscription: ${user.stripeSubscription || 'N/A'}`);
      console.log(`   - Última atualização: ${user.updatedAt}`);
    });
    
    // Verificar eventos de checkout recentes
    console.log('\n📋 Verificando eventos de checkout recentes...');
    const { data: recentEvents, error: eventsError } = await supabase
      .from('webhook_events')
      .select('event_id, event_type, created_at')
      .eq('event_type', 'checkout.session.completed')
      .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
      .order('created_at', { ascending: false })
      .limit(10);
    
    if (eventsError) {
      console.log('❌ Erro ao buscar eventos:', eventsError.message);
    } else if (recentEvents && recentEvents.length > 0) {
      console.log(`📊 ${recentEvents.length} eventos de checkout nos últimos 7 dias:`);
      recentEvents.forEach((event, index) => {
        console.log(`   ${index + 1}. ${event.event_id} - ${event.created_at}`);
      });
    } else {
      console.log('📊 Nenhum evento de checkout nos últimos 7 dias');
    }
    
    console.log('\n' + '=' .repeat(60));
    console.log('✅ Verificação concluída!');
    
    // Resumo final
    const freeUsers = planCounts['FREE'] || 0;
    const paidUsers = Object.entries(planCounts)
      .filter(([code]) => code !== 'FREE')
      .reduce((sum, [, count]) => sum + count, 0);
    
    console.log('\n🎯 RESUMO FINAL:');
    console.log(`   📊 Total de usuários: ${subscriptions.length}`);
    console.log(`   🆓 Usuários no plano FREE: ${freeUsers}`);
    console.log(`   💰 Usuários em planos pagos: ${paidUsers}`);
    
    if (freeUsers === 0) {
      console.log('\n🎉 EXCELENTE! Todos os usuários estão em planos pagos!');
      console.log('✅ O fluxo de mudança de plano está funcionando corretamente!');
    } else {
      console.log('\n⚠️ Há usuários no plano FREE que podem precisar de atenção.');
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

verifyAllSubscriptions();