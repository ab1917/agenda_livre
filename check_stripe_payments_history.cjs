const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkStripePaymentsHistory() {
  try {
    console.log('🔍 VERIFICAÇÃO COMPLETA DE PAGAMENTOS STRIPE');
    console.log('=' .repeat(80));
    console.log(`📅 Data da verificação: ${new Date().toLocaleString('pt-BR')}`);
    console.log('');

    // 1. Buscar todos os eventos de webhook relacionados a pagamentos
    console.log('📊 1. EVENTOS DE WEBHOOK DE PAGAMENTOS');
    console.log('-' .repeat(50));
    
    const { data: paymentEvents, error: eventsError } = await supabase
      .from('webhook_events')
      .select('*')
      .in('event_type', [
        'checkout.session.completed',
        'invoice.payment_succeeded', 
        'invoice_payment.paid',
        'invoice.payment_failed',
        'customer.subscription.created',
        'customer.subscription.updated',
        'customer.subscription.deleted',
        'payment_intent.succeeded',
        'payment_intent.payment_failed'
      ])
      .order('created_at', { ascending: false });

    if (eventsError) {
      console.error('❌ Erro ao buscar eventos:', eventsError);
      return;
    }

    console.log(`📈 Total de eventos de pagamento: ${paymentEvents.length}`);
    
    // Agrupar eventos por tipo
    const eventsByType = paymentEvents.reduce((acc, event) => {
      acc[event.event_type] = (acc[event.event_type] || 0) + 1;
      return acc;
    }, {});

    console.log('\n📋 Distribuição por tipo de evento:');
    Object.entries(eventsByType).forEach(([type, count]) => {
      console.log(`   ${type}: ${count} eventos`);
    });

    // 2. Analisar todos os usuários com assinaturas
    console.log('\n\n👥 2. ANÁLISE DE USUÁRIOS E ASSINATURAS');
    console.log('-' .repeat(50));
    
    const { data: allSubscriptions, error: subsError } = await supabase
      .from('subscriptions')
      .select(`
        *,
        users!inner(id, name, email, created_at),
        plans!inner(code, name, price)
      `)
      .order('created_at', { ascending: false });

    if (subsError) {
      console.error('❌ Erro ao buscar assinaturas:', subsError);
      return;
    }

    console.log(`👤 Total de usuários com assinaturas: ${allSubscriptions.length}`);

    // Agrupar por plano
    const usersByPlan = allSubscriptions.reduce((acc, sub) => {
      const planCode = sub.plans.code;
      if (!acc[planCode]) {
        acc[planCode] = {
          count: 0,
          users: [],
          totalRevenue: 0
        };
      }
      acc[planCode].count++;
      acc[planCode].users.push({
        name: sub.users.name,
        email: sub.users.email,
        status: sub.status,
        created: sub.created_at,
        stripeCustomer: sub.stripe_customer_id,
        stripeSubscription: sub.stripe_subscription_id
      });
      acc[planCode].totalRevenue += parseFloat(sub.plans.price || 0);
      return acc;
    }, {});

    console.log('\n📊 Distribuição por plano:');
    Object.entries(usersByPlan).forEach(([plan, data]) => {
      console.log(`\n   📦 ${plan}:`);
      console.log(`      👥 Usuários: ${data.count}`);
      console.log(`      💰 Receita potencial: R$ ${data.totalRevenue.toFixed(2)}`);
      
      if (data.users.length <= 10) {
        console.log('      📋 Usuários:');
        data.users.forEach(user => {
          console.log(`         • ${user.name} (${user.email}) - ${user.status}`);
          if (user.stripeCustomer) {
            console.log(`           Stripe Customer: ${user.stripeCustomer}`);
          }
        });
      } else {
        console.log(`      📋 Primeiros 5 usuários:`);
        data.users.slice(0, 5).forEach(user => {
          console.log(`         • ${user.name} (${user.email}) - ${user.status}`);
        });
        console.log(`         ... e mais ${data.users.length - 5} usuários`);
      }
    });

    // 3. Verificar eventos de pagamento por usuário
    console.log('\n\n💳 3. HISTÓRICO DE PAGAMENTOS POR USUÁRIO');
    console.log('-' .repeat(50));
    
    const usersWithPayments = [];
    
    for (const subscription of allSubscriptions) {
      const userPaymentEvents = paymentEvents.filter(event => {
        const eventData = event.event_data;
        const customerId = eventData.object?.customer;
        const clientReferenceId = eventData.object?.client_reference_id;
        
        return customerId === subscription.stripe_customer_id || 
               clientReferenceId === subscription.user_id;
      });
      
      if (userPaymentEvents.length > 0) {
        usersWithPayments.push({
          user: subscription.users,
          subscription: subscription,
          events: userPaymentEvents
        });
      }
    }

    console.log(`💰 Usuários com eventos de pagamento: ${usersWithPayments.length}`);
    
    usersWithPayments.forEach((userPayment, index) => {
      console.log(`\n${index + 1}. 👤 ${userPayment.user.name} (${userPayment.user.email})`);
      console.log(`   📦 Plano atual: ${userPayment.subscription.plans.code}`);
      console.log(`   📊 Status: ${userPayment.subscription.status}`);
      console.log(`   🎯 Eventos de pagamento: ${userPayment.events.length}`);
      
      userPayment.events.forEach(event => {
        console.log(`      • ${event.event_type} - ${new Date(event.created_at).toLocaleString('pt-BR')}`);
        
        // Extrair informações específicas do evento
        const eventData = event.event_data.object;
        if (event.event_type === 'checkout.session.completed') {
          console.log(`        💰 Valor: ${eventData.amount_total ? (eventData.amount_total / 100).toFixed(2) : 'N/A'} ${eventData.currency || ''}`);
          console.log(`        📋 Status: ${eventData.payment_status}`);
        } else if (event.event_type.includes('invoice')) {
          console.log(`        💰 Valor: ${eventData.amount_paid ? (eventData.amount_paid / 100).toFixed(2) : 'N/A'} ${eventData.currency || ''}`);
          console.log(`        📋 Status: ${eventData.status}`);
        }
      });
    });

    // 4. Verificar problemas e inconsistências
    console.log('\n\n⚠️  4. PROBLEMAS E INCONSISTÊNCIAS DETECTADAS');
    console.log('-' .repeat(50));
    
    const issues = [];
    
    // Usuários com eventos de pagamento mas ainda no plano FREE
    const freeUsersWithPayments = usersWithPayments.filter(up => 
      up.subscription.plans.code === 'FREE' && 
      up.events.some(e => e.event_type === 'checkout.session.completed')
    );
    
    if (freeUsersWithPayments.length > 0) {
      issues.push({
        type: 'Usuários no plano FREE com pagamentos',
        count: freeUsersWithPayments.length,
        users: freeUsersWithPayments.map(up => up.user.email)
      });
    }
    
    // Usuários sem Stripe Customer ID
    const usersWithoutStripeId = allSubscriptions.filter(sub => 
      !sub.stripe_customer_id && sub.plans.code !== 'FREE'
    );
    
    if (usersWithoutStripeId.length > 0) {
      issues.push({
        type: 'Usuários pagos sem Stripe Customer ID',
        count: usersWithoutStripeId.length,
        users: usersWithoutStripeId.map(sub => sub.users.email)
      });
    }
    
    // Eventos de pagamento sem usuário correspondente
    const orphanEvents = paymentEvents.filter(event => {
      const eventData = event.event_data;
      const customerId = eventData.object?.customer;
      const clientReferenceId = eventData.object?.client_reference_id;
      
      return !allSubscriptions.some(sub => 
        sub.stripe_customer_id === customerId || 
        sub.user_id === clientReferenceId
      );
    });
    
    if (orphanEvents.length > 0) {
      issues.push({
        type: 'Eventos de pagamento órfãos (sem usuário)',
        count: orphanEvents.length,
        events: orphanEvents.map(e => ({ id: e.event_id, type: e.event_type }))
      });
    }
    
    if (issues.length === 0) {
      console.log('✅ Nenhum problema detectado! Todos os pagamentos estão consistentes.');
    } else {
      issues.forEach((issue, index) => {
        console.log(`\n${index + 1}. 🚨 ${issue.type}`);
        console.log(`   📊 Quantidade: ${issue.count}`);
        
        if (issue.users) {
          console.log('   👥 Usuários afetados:');
          issue.users.forEach(email => console.log(`      • ${email}`));
        }
        
        if (issue.events) {
          console.log('   📋 Eventos órfãos:');
          issue.events.slice(0, 5).forEach(event => {
            console.log(`      • ${event.id} (${event.type})`);
          });
          if (issue.events.length > 5) {
            console.log(`      ... e mais ${issue.events.length - 5} eventos`);
          }
        }
      });
    }

    // 5. Estatísticas gerais
    console.log('\n\n📈 5. ESTATÍSTICAS GERAIS');
    console.log('-' .repeat(50));
    
    const totalRevenue = Object.values(usersByPlan).reduce((sum, plan) => sum + plan.totalRevenue, 0);
    const activeSubscriptions = allSubscriptions.filter(sub => sub.status === 'active').length;
    const successfulPayments = paymentEvents.filter(e => 
      e.event_type === 'checkout.session.completed' || 
      e.event_type === 'invoice.payment_succeeded' ||
      e.event_type === 'invoice_payment.paid'
    ).length;
    
    console.log(`💰 Receita total potencial: R$ ${totalRevenue.toFixed(2)}`);
    console.log(`✅ Assinaturas ativas: ${activeSubscriptions}`);
    console.log(`💳 Pagamentos bem-sucedidos: ${successfulPayments}`);
    console.log(`📊 Total de eventos processados: ${paymentEvents.length}`);
    console.log(`⚠️  Problemas detectados: ${issues.length}`);
    
    const conversionRate = allSubscriptions.length > 0 ? 
      (successfulPayments / allSubscriptions.length * 100).toFixed(1) : '0';
    console.log(`📈 Taxa de conversão: ${conversionRate}%`);

    // 6. Recomendações
    console.log('\n\n💡 6. RECOMENDAÇÕES');
    console.log('-' .repeat(50));
    
    if (issues.length > 0) {
      console.log('🔧 Ações recomendadas:');
      console.log('1. Investigar usuários no plano FREE com pagamentos');
      console.log('2. Corrigir manualmente os planos não atualizados');
      console.log('3. Verificar configuração do webhook atual');
      console.log('4. Reenviar eventos falhos do Stripe Dashboard');
      console.log('5. Implementar monitoramento automático de inconsistências');
    } else {
      console.log('✅ Sistema funcionando corretamente!');
      console.log('💡 Sugestões de melhoria:');
      console.log('1. Implementar alertas para falhas de pagamento');
      console.log('2. Criar dashboard de métricas em tempo real');
      console.log('3. Automatizar relatórios mensais de receita');
    }

  } catch (error) {
    console.error('❌ Erro geral na verificação:', error);
  }
}

// Executar verificação
checkStripePaymentsHistory()
  .then(() => {
    console.log('\n✅ Verificação completa de pagamentos concluída!');
    console.log('=' .repeat(80));
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Erro na verificação:', error);
    process.exit(1);
  });