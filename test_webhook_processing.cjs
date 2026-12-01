const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function testWebhookProcessing() {
  try {
    console.log('🧪 Testando processamento de webhook...');
    console.log('=' .repeat(60));
    
    // Buscar o evento mais recente
    const { data: recentEvent, error } = await supabase
      .from('webhook_events')
      .select('*')
      .eq('event_type', 'checkout.session.completed')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    if (error) {
      console.error('❌ Erro ao buscar evento:', error);
      return;
    }
    
    if (!recentEvent) {
      console.log('⚠️ Nenhum evento encontrado');
      return;
    }
    
    console.log(`🔍 Analisando evento: ${recentEvent.event_id}`);
    console.log(`📅 Data: ${new Date(recentEvent.created_at).toLocaleString('pt-BR')}`);
    
    // Verificar estrutura dos dados
    const eventData = recentEvent.event_data;
    console.log('\n📋 Estrutura do evento:');
    console.log('- event_data existe:', !!eventData);
    console.log('- event_data.object existe:', !!eventData?.object);
    
    if (eventData?.object) {
      const sessionData = eventData.object;
      console.log('\n💳 Dados da sessão:');
      console.log('- ID:', sessionData.id);
      console.log('- Status:', sessionData.status);
      console.log('- Payment Status:', sessionData.payment_status);
      console.log('- Client Reference ID:', sessionData.client_reference_id);
      console.log('- Customer ID:', sessionData.customer);
      console.log('- Subscription ID:', sessionData.subscription);
      
      // Verificar se o usuário existe
      if (sessionData.client_reference_id) {
        const { data: user, error: userError } = await supabase
          .from('users')
          .select('id, email, name')
          .eq('id', sessionData.client_reference_id)
          .single();
        
        if (userError) {
          console.log('❌ Erro ao buscar usuário:', userError.message);
        } else if (user) {
          console.log(`\n👤 Usuário encontrado: ${user.email}`);
          
          // Verificar assinatura atual
          const { data: subscription, error: subError } = await supabase
            .from('subscriptions')
            .select(`
              plan_id,
              status,
              stripe_customer_id,
              stripe_subscription_id,
              plans!inner(code, name, price)
            `)
            .eq('user_id', user.id)
            .single();
          
          if (subError) {
            console.log('❌ Erro ao buscar assinatura:', subError.message);
          } else if (subscription) {
            console.log(`📋 Plano atual: ${subscription.plans.name} (${subscription.plans.code})`);
            console.log(`💰 Preço: R$ ${subscription.plans.price}`);
            console.log(`📊 Status: ${subscription.status}`);
            console.log(`🔗 Stripe Customer: ${subscription.stripe_customer_id || 'N/A'}`);
            console.log(`🔗 Stripe Subscription: ${subscription.stripe_subscription_id || 'N/A'}`);
            
            // Verificar se precisa atualizar
            const needsUpdate = (
              sessionData.payment_status === 'paid' &&
              sessionData.status === 'complete' &&
              subscription.plans.code === 'FREE'
            );
            
            if (needsUpdate) {
              console.log('\n⚠️ PROBLEMA DETECTADO: Usuário pagou mas ainda está no plano FREE!');
              console.log('🔧 Este evento deveria ter atualizado o plano automaticamente.');
            } else {
              console.log('\n✅ Tudo parece estar correto com este evento.');
            }
          }
        }
      }
    }
    
    // Verificar se há eventos não processados
    console.log('\n🔍 Verificando eventos não processados...');
    const { data: unprocessedEvents, error: unprocessedError } = await supabase
      .from('webhook_events')
      .select('event_id, created_at, event_data')
      .eq('event_type', 'checkout.session.completed')
      .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
      .order('created_at', { ascending: false });
    
    if (unprocessedError) {
      console.log('❌ Erro ao buscar eventos:', unprocessedError.message);
    } else if (unprocessedEvents && unprocessedEvents.length > 0) {
      console.log(`📊 ${unprocessedEvents.length} eventos nas últimas 24 horas`);
      
      let problemEvents = 0;
      for (const event of unprocessedEvents) {
        const sessionData = event.event_data?.object;
        if (sessionData?.client_reference_id && sessionData.payment_status === 'paid') {
          // Verificar se usuário ainda está no FREE
          const { data: user } = await supabase
            .from('users')
            .select('id')
            .eq('id', sessionData.client_reference_id)
            .single();
          
          if (user) {
            const { data: subscription } = await supabase
              .from('subscriptions')
              .select('plans!inner(code)')
              .eq('user_id', user.id)
              .single();
            
            if (subscription?.plans?.code === 'FREE') {
              problemEvents++;
              console.log(`⚠️ Evento problemático: ${event.event_id} - ${event.created_at}`);
            }
          }
        }
      }
      
      if (problemEvents > 0) {
        console.log(`\n🚨 ATENÇÃO: ${problemEvents} evento(s) com problemas detectados!`);
        console.log('💡 Recomendação: Execute o script de correção.');
      } else {
        console.log('\n✅ Todos os eventos parecem ter sido processados corretamente.');
      }
    }
    
    console.log('\n' + '=' .repeat(60));
    console.log('✅ Teste concluído!');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

testWebhookProcessing();