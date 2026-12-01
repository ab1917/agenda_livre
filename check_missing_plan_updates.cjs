const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkMissingPlanUpdates() {
  try {
    console.log('🔍 Verificando usuários com planos não atualizados após pagamentos...');
    console.log('=' .repeat(80));

    // 1. Buscar eventos de pagamento bem-sucedido
    const { data: paymentEvents, error: eventsError } = await supabase
      .from('webhook_events')
      .select('*')
      .in('event_type', ['checkout.session.completed', 'invoice.payment_succeeded', 'invoice_payment.paid'])
      .order('created_at', { ascending: false });

    if (eventsError) {
      console.error('❌ Erro ao buscar eventos:', eventsError);
      return;
    }

    console.log(`📊 Total de eventos de pagamento encontrados: ${paymentEvents.length}`);
    console.log('');

    const issuesFound = [];

    // 2. Analisar cada evento de pagamento
    for (const event of paymentEvents) {
      try {
        const eventData = event.event_data;
        let customerId = null;
        let subscriptionId = null;
        let clientReferenceId = null;
        let eventType = event.event_type;

        // Extrair dados dependendo do tipo de evento
        if (eventType === 'checkout.session.completed') {
          customerId = eventData.object?.customer;
          subscriptionId = eventData.object?.subscription;
          clientReferenceId = eventData.object?.client_reference_id;
        } else if (eventType === 'invoice.payment_succeeded' || eventType === 'invoice_payment.paid') {
          customerId = eventData.object?.customer;
          subscriptionId = eventData.object?.subscription;
        }

        if (!customerId) continue;

        // 3. Verificar se existe assinatura ativa para este customer
        const { data: subscription, error: subError } = await supabase
          .from('subscriptions')
          .select(`
            *,
            plans!inner(code, name, price)
          `)
          .eq('stripe_customer_id', customerId)
          .single();

        if (subError && subError.code !== 'PGRST116') {
          console.error(`❌ Erro ao buscar assinatura para customer ${customerId}:`, subError);
          continue;
        }

        // 4. Se não encontrou assinatura, pode ser um problema
        if (!subscription) {
          // Tentar buscar por client_reference_id se disponível
          if (clientReferenceId) {
            const { data: userSub, error: userSubError } = await supabase
              .from('subscriptions')
              .select(`
                *,
                plans!inner(code, name, price)
              `)
              .eq('user_id', clientReferenceId)
              .single();

            if (!userSub || userSub.plans.code === 'FREE') {
              issuesFound.push({
                eventId: event.event_id,
                eventType: eventType,
                customerId: customerId,
                userId: clientReferenceId,
                subscriptionId: subscriptionId,
                issue: 'Pagamento processado mas usuário ainda no plano FREE ou sem assinatura',
                eventDate: event.created_at
              });
            }
          } else {
            issuesFound.push({
              eventId: event.event_id,
              eventType: eventType,
              customerId: customerId,
              subscriptionId: subscriptionId,
              issue: 'Customer não encontrado na tabela subscriptions',
              eventDate: event.created_at
            });
          }
        } else {
          // 5. Verificar se o plano é adequado (não FREE para pagamentos)
          if (subscription.plans.code === 'FREE' && subscriptionId) {
            issuesFound.push({
              eventId: event.event_id,
              eventType: eventType,
              customerId: customerId,
              userId: subscription.user_id,
              subscriptionId: subscriptionId,
              currentPlan: subscription.plans.code,
              issue: 'Usuário ainda no plano FREE após pagamento de assinatura',
              eventDate: event.created_at
            });
          }
        }

      } catch (error) {
        console.error(`❌ Erro ao processar evento ${event.event_id}:`, error);
      }
    }

    // 6. Relatório de problemas encontrados
    console.log('\n📋 RELATÓRIO DE PROBLEMAS ENCONTRADOS');
    console.log('=' .repeat(80));

    if (issuesFound.length === 0) {
      console.log('✅ Nenhum problema encontrado! Todos os pagamentos parecem ter sido processados corretamente.');
    } else {
      console.log(`⚠️  Encontrados ${issuesFound.length} possíveis problemas:\n`);

      issuesFound.forEach((issue, index) => {
        console.log(`${index + 1}. 🚨 PROBLEMA DETECTADO`);
        console.log(`   📅 Data: ${new Date(issue.eventDate).toLocaleString('pt-BR')}`);
        console.log(`   🆔 Event ID: ${issue.eventId}`);
        console.log(`   📝 Tipo: ${issue.eventType}`);
        console.log(`   👤 Customer ID: ${issue.customerId}`);
        if (issue.userId) console.log(`   🔑 User ID: ${issue.userId}`);
        if (issue.subscriptionId) console.log(`   📋 Subscription ID: ${issue.subscriptionId}`);
        if (issue.currentPlan) console.log(`   📦 Plano Atual: ${issue.currentPlan}`);
        console.log(`   ⚠️  Problema: ${issue.issue}`);
        console.log('');
      });

      // 7. Sugestões de correção
      console.log('\n🔧 SUGESTÕES DE CORREÇÃO');
      console.log('=' .repeat(80));
      console.log('Para cada problema encontrado, você pode:');
      console.log('1. Verificar os logs do webhook para entender por que falhou');
      console.log('2. Reenviar o evento do Stripe Dashboard');
      console.log('3. Corrigir manualmente o plano do usuário');
      console.log('4. Verificar se o webhook está funcionando corretamente');
    }

    // 8. Estatísticas gerais
    console.log('\n📊 ESTATÍSTICAS GERAIS');
    console.log('=' .repeat(80));
    
    const { data: totalUsers, error: usersError } = await supabase
      .from('subscriptions')
      .select('plans!inner(code)', { count: 'exact' });

    if (!usersError) {
      const planCounts = totalUsers.reduce((acc, sub) => {
        acc[sub.plans.code] = (acc[sub.plans.code] || 0) + 1;
        return acc;
      }, {});

      console.log('Distribuição atual de planos:');
      Object.entries(planCounts).forEach(([plan, count]) => {
        console.log(`  📦 ${plan}: ${count} usuários`);
      });
    }

    console.log(`\n🎯 Total de eventos analisados: ${paymentEvents.length}`);
    console.log(`⚠️  Problemas encontrados: ${issuesFound.length}`);
    console.log(`✅ Taxa de sucesso: ${((paymentEvents.length - issuesFound.length) / paymentEvents.length * 100).toFixed(1)}%`);

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

// Executar verificação
checkMissingPlanUpdates()
  .then(() => {
    console.log('\n✅ Verificação concluída!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Erro na verificação:', error);
    process.exit(1);
  });