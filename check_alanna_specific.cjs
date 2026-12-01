const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkAlannaSpecific() {
  try {
    console.log('🔍 Investigando problema da Alanna Sampaio...');
    console.log('=' .repeat(60));
    
    // Buscar dados da Alanna
    const { data: alanna, error: alannaError } = await supabase
      .from('users')
      .select('id, email, name, created_at')
      .eq('email', 'alanna.sampaio.as@gmail.com')
      .single();
    
    if (alannaError) {
      console.error('❌ Erro ao buscar Alanna:', alannaError);
      return;
    }
    
    console.log('👤 Dados da Alanna:');
    console.log(`   ID: ${alanna.id}`);
    console.log(`   Nome: ${alanna.name}`);
    console.log(`   Email: ${alanna.email}`);
    console.log(`   Criado em: ${new Date(alanna.created_at).toLocaleString('pt-BR')}`);
    
    // Buscar TODOS os eventos de webhook que mencionam o ID da Alanna
    console.log('\n🔍 Buscando eventos de webhook para Alanna...');
    const { data: events, error: eventsError } = await supabase
      .from('webhook_events')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (eventsError) {
      console.error('❌ Erro ao buscar eventos:', eventsError);
      return;
    }
    
    const alannaEvents = events.filter(event => {
      const eventStr = JSON.stringify(event.event_data);
      return eventStr.includes(alanna.id);
    });
    
    console.log(`📊 Eventos encontrados para Alanna: ${alannaEvents.length}`);
    
    if (alannaEvents.length > 0) {
      for (let i = 0; i < alannaEvents.length; i++) {
        const event = alannaEvents[i];
        console.log(`\n${i+1}. Event ID: ${event.id}`);
        console.log(`   Tipo: ${event.event_type}`);
        console.log(`   Data: ${new Date(event.created_at).toLocaleString('pt-BR')}`);
        
        if (event.event_type === 'checkout.session.completed') {
          const session = event.event_data?.object;
          console.log(`   🎯 CHECKOUT ENCONTRADO!`);
          console.log(`   Customer ID: ${session?.customer}`);
          console.log(`   Subscription ID: ${session?.subscription}`);
          console.log(`   Status: ${session?.status}`);
          console.log(`   Payment Status: ${session?.payment_status}`);
          
          // Verificar se este customer_id existe em alguma assinatura
          if (session?.customer) {
            const { data: subWithCustomer, error: subError } = await supabase
              .from('subscriptions')
              .select('*')
              .eq('stripe_customer_id', session.customer);
            
            if (subError) {
              console.log(`   ❌ Erro ao buscar assinatura: ${subError.message}`);
            } else if (subWithCustomer && subWithCustomer.length > 0) {
              console.log(`   ✅ Assinatura encontrada com este customer_id`);
              subWithCustomer.forEach(sub => {
                console.log(`      - User ID: ${sub.user_id}`);
                console.log(`      - Plan ID: ${sub.plan_id}`);
                console.log(`      - Status: ${sub.status}`);
              });
            } else {
              console.log(`   ❌ PROBLEMA: Nenhuma assinatura encontrada com customer_id ${session.customer}`);
            }
          }
        }
        
        // Mostrar dados do evento (limitado)
        console.log(`   Dados: ${JSON.stringify(event.event_data).substring(0, 200)}...`);
      }
    } else {
      console.log('❌ Nenhum evento de webhook encontrado para Alanna');
    }
    
    // Verificar assinatura atual da Alanna
    console.log('\n📋 Verificando assinatura atual da Alanna...');
    const { data: subscription, error: subError } = await supabase
      .from('subscriptions')
      .select(`
        *,
        plans(code, name)
      `)
      .eq('user_id', alanna.id)
      .single();
    
    if (subError) {
      console.error('❌ Erro ao buscar assinatura:', subError);
    } else {
      console.log('📊 Assinatura atual:');
      console.log(`   ID: ${subscription.id}`);
      console.log(`   Plano: ${subscription.plans?.code} (${subscription.plans?.name})`);
      console.log(`   Status: ${subscription.status}`);
      console.log(`   Stripe Customer: ${subscription.stripe_customer_id || 'N/A'}`);
      console.log(`   Stripe Subscription: ${subscription.stripe_subscription_id || 'N/A'}`);
      console.log(`   Criado em: ${new Date(subscription.created_at).toLocaleString('pt-BR')}`);
      console.log(`   Atualizado em: ${new Date(subscription.updated_at).toLocaleString('pt-BR')}`);
    }
    
    // Verificar qual webhook está ativo
    console.log('\n🔧 Verificando qual webhook está sendo usado...');
    console.log('Arquivos de webhook disponíveis:');
    console.log('- stripe-webhook/index.ts (original)');
    console.log('- stripe-webhook-fixed/index.ts (corrigido)');
    console.log('- stripe-webhook-enhanced/index.ts (melhorado)');
    
    console.log('\n💡 DIAGNÓSTICO:');
    if (alannaEvents.length > 0) {
      console.log('✅ Alanna fez um pagamento (evento de checkout encontrado)');
      console.log('❌ Mas o webhook não atualizou corretamente a assinatura');
      console.log('🔧 Possíveis causas:');
      console.log('   1. Webhook antigo sendo usado (sem correções)');
      console.log('   2. Erro no processamento do evento');
      console.log('   3. Problema na função create_plan_limits_for_user');
    } else {
      console.log('❌ Nenhum evento de pagamento encontrado para Alanna');
      console.log('🔧 Possíveis causas:');
      console.log('   1. Pagamento não foi processado pelo webhook');
      console.log('   2. Webhook não está configurado corretamente');
      console.log('   3. Evento não foi registrado no banco');
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

checkAlannaSpecific();