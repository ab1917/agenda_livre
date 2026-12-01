const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkAlannaPayment() {
  try {
    console.log('🔍 Verificando eventos de webhook recentes...');
    console.log('=' .repeat(60));
    
    // Buscar eventos de checkout recentes
    const { data: events, error } = await supabase
      .from('webhook_events')
      .select('*')
      .eq('event_type', 'checkout.session.completed')
      .order('created_at', { ascending: false })
      .limit(10);
    
    if (error) {
      console.error('❌ Erro ao buscar eventos:', error);
      return;
    }
    
    console.log(`📊 Eventos de checkout encontrados: ${events?.length || 0}`);
    
    if (events && events.length > 0) {
      for (let i = 0; i < events.length; i++) {
        const event = events[i];
        const session = event.event_data?.object;
        
        console.log(`\n${i+1}. Event ID: ${event.id}`);
        console.log(`   Data: ${new Date(event.created_at).toLocaleString('pt-BR')}`);
        console.log(`   Customer: ${session?.customer}`);
        console.log(`   Client Ref: ${session?.client_reference_id}`);
        console.log(`   Status: ${session?.status}`);
        console.log(`   Payment Status: ${session?.payment_status}`);
        
        // Se temos client_reference_id, buscar dados do usuário
        if (session?.client_reference_id) {
          const { data: user, error: userError } = await supabase
            .from('users')
            .select('email, name')
            .eq('id', session.client_reference_id)
            .single();
          
          if (!userError && user) {
            console.log(`   Usuário: ${user.name} (${user.email})`);
            
            // Verificar se é Alanna Sampaio
            if (user.name?.toLowerCase().includes('alanna') || user.email?.toLowerCase().includes('alanna')) {
              console.log('🎯 ENCONTRADO: Este é o evento da Alanna Sampaio!');
              
              // Verificar assinatura atual
              const { data: subscription, error: subError } = await supabase
                .from('subscriptions')
                .select(`
                  *,
                  plans(code, name)
                `)
                .eq('user_id', session.client_reference_id)
                .single();
              
              if (!subError && subscription) {
                console.log('📋 Assinatura atual:');
                console.log(`   Plano: ${subscription.plans?.code} (${subscription.plans?.name})`);
                console.log(`   Status: ${subscription.status}`);
                console.log(`   Stripe Customer: ${subscription.stripe_customer_id}`);
                console.log(`   Stripe Subscription: ${subscription.stripe_subscription_id}`);
              } else {
                console.log('❌ Erro ao buscar assinatura:', subError);
              }
            }
          }
        }
      }
    }
    
    // Buscar também por nome/email diretamente
    console.log('\n🔍 Buscando usuários com nome "Alanna"...');
    const { data: alannaUsers, error: alannaError } = await supabase
      .from('users')
      .select('id, email, name')
      .or('name.ilike.%alanna%, email.ilike.%alanna%');
    
    if (alannaError) {
      console.error('❌ Erro ao buscar usuários Alanna:', alannaError);
    } else if (alannaUsers && alannaUsers.length > 0) {
      console.log(`📊 Usuários encontrados: ${alannaUsers.length}`);
      
      for (const user of alannaUsers) {
        console.log(`\n👤 ${user.name} (${user.email})`);
        
        // Verificar assinatura
        const { data: subscription, error: subError } = await supabase
          .from('subscriptions')
          .select(`
            *,
            plans(code, name)
          `)
          .eq('user_id', user.id)
          .single();
        
        if (!subError && subscription) {
          console.log(`   Plano atual: ${subscription.plans?.code} (${subscription.plans?.name})`);
          console.log(`   Status: ${subscription.status}`);
          console.log(`   Stripe Customer: ${subscription.stripe_customer_id || 'N/A'}`);
          console.log(`   Stripe Subscription: ${subscription.stripe_subscription_id || 'N/A'}`);
        } else {
          console.log('   ❌ Sem assinatura encontrada');
        }
      }
    } else {
      console.log('❌ Nenhum usuário com nome "Alanna" encontrado');
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

checkAlannaPayment();