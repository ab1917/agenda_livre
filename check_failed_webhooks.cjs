const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkFailedWebhooks() {
  try {
    console.log('🔍 Verificando webhooks que falharam recentemente...');
    console.log('=' .repeat(60));
    
    // Buscar eventos de checkout.session.completed dos últimos 3 dias
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
    
    const { data: events, error } = await supabase
      .from('webhook_events')
      .select('*')
      .eq('event_type', 'checkout.session.completed')
      .gte('created_at', threeDaysAgo.toISOString())
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('❌ Erro ao buscar eventos:', error);
      return;
    }
    
    console.log(`📊 Encontrados ${events.length} eventos de checkout nos últimos 3 dias`);
    
    // Limitar a apenas 1 evento para análise
    const eventsToAnalyze = events.slice(0, 1);
    
    for (const event of eventsToAnalyze) {
      console.log('\n' + '='.repeat(50));
      console.log(`🆔 Event ID: ${event.id}`);
      console.log(`📅 Data: ${new Date(event.created_at).toLocaleString('pt-BR')}`);
      
      console.log(`📦 Event Data:`, JSON.stringify(event.event_data, null, 2));
      
      const eventData = event.event_data;
      const sessionData = eventData?.data?.object;
      
      if (sessionData) {
        console.log(`\n📋 Dados da sessão:`);
        console.log(`- Session ID: ${sessionData.id}`);
        console.log(`- Customer ID: ${sessionData.customer}`);
        console.log(`- Subscription ID: ${sessionData.subscription}`);
        console.log(`- Client Reference ID: ${sessionData.client_reference_id}`);
        console.log(`- Status: ${sessionData.status}`);
        console.log(`- Payment Status: ${sessionData.payment_status}`);
        
        // Verificar se o usuário existe e qual seu plano atual
        if (sessionData.client_reference_id) {
          try {
            // Buscar usuário
            const { data: user, error: userError } = await supabase
              .from('users')
              .select('id, email, name')
              .eq('id', sessionData.client_reference_id)
              .single();
            
            if (userError) {
              console.log(`❌ Erro ao buscar usuário: ${userError.message}`);
              continue;
            }
            
            console.log(`\n👤 Usuário encontrado:`);
            console.log(`- ID: ${user.id}`);
            console.log(`- Email: ${user.email}`);
            console.log(`- Nome: ${user.name}`);
            
            // Buscar assinatura atual
            const { data: subscription, error: subError } = await supabase
              .from('subscriptions')
              .select(`
                *,
                plans!inner(id, name, code)
              `)
              .eq('user_id', user.id)
              .single();
            
            if (subError) {
              console.log(`❌ Erro ao buscar assinatura: ${subError.message}`);
              console.log(`🚨 USUÁRIO SEM ASSINATURA - PRECISA SER CORRIGIDO!`);
            } else {
              console.log(`\n💳 Assinatura atual:`);
              console.log(`- Plano: ${subscription.plans.name} (${subscription.plans.code})`);
              console.log(`- Status: ${subscription.status}`);
              console.log(`- Stripe Customer ID: ${subscription.stripe_customer_id}`);
              console.log(`- Stripe Subscription ID: ${subscription.stripe_subscription_id}`);
              
              // Verificar se o plano está correto
              if (subscription.plans.code === 'FREE') {
                console.log(`🚨 PROBLEMA: Usuário ainda está no plano FREE após checkout!`);
              } else {
                console.log(`✅ Plano atualizado corretamente`);
              }
            }
            
          } catch (err) {
            console.log(`❌ Erro ao processar usuário: ${err.message}`);
          }
        } else {
          console.log(`⚠️ Evento sem client_reference_id`);
        }
      }
    }
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ Verificação concluída!');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

checkFailedWebhooks();