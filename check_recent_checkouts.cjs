const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkRecentCheckouts() {
  try {
    console.log('🔍 Verificando eventos de checkout recentes...');
    console.log('=' .repeat(60));
    
    // Buscar eventos de checkout.session.completed dos últimos dias
    const { data: events, error } = await supabase
      .from('webhook_events')
      .select('*')
      .eq('event_type', 'checkout.session.completed')
      .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()) // últimos 7 dias
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('❌ Erro ao buscar eventos:', error);
      return;
    }
    
    if (!events || events.length === 0) {
      console.log('⚠️ Nenhum evento de checkout encontrado nos últimos 7 dias');
      return;
    }
    
    console.log(`📊 Encontrados ${events.length} eventos de checkout`);
    
    for (const event of events) {
      const session = event.event_data?.object;
      if (!session) continue;
      
      const clientReferenceId = session.client_reference_id;
      if (!clientReferenceId) {
        console.log(`⚠️ Evento ${event.event_id}: sem client_reference_id`);
        continue;
      }
      
      console.log(`\n📋 Evento: ${event.event_id}`);
      console.log(`📅 Data: ${event.created_at}`);
      console.log(`👤 User ID: ${clientReferenceId}`);
      console.log(`💳 Customer: ${session.customer}`);
      console.log(`📝 Subscription: ${session.subscription}`);
      
      // Verificar se o usuário tem assinatura ativa
      const { data: subscription, error: subError } = await supabase
        .from('subscriptions')
        .select(`
          *,
          plans:plan_id(code, name, price)
        `)
        .eq('user_id', clientReferenceId)
        .single();
      
      if (subError) {
        console.log(`❌ Erro ao buscar assinatura: ${subError.message}`);
        
        // Verificar se o usuário existe
        const { data: user, error: userError } = await supabase
          .from('users')
          .select('id, email, name')
          .eq('id', clientReferenceId)
          .single();
        
        if (userError) {
          console.log(`❌ Usuário não encontrado: ${userError.message}`);
        } else {
          console.log(`👤 Usuário encontrado: ${user.email}`);
          console.log(`🚨 PROBLEMA: Usuário existe mas não tem assinatura!`);
        }
      } else {
        console.log(`✅ Assinatura encontrada:`);
        console.log(`   - Plano: ${subscription.plans.code} (${subscription.plans.name})`);
        console.log(`   - Status: ${subscription.status}`);
        console.log(`   - Stripe Customer: ${subscription.stripe_customer_id}`);
        console.log(`   - Stripe Subscription: ${subscription.stripe_subscription_id}`);
        
        if (subscription.plans.code === 'FREE') {
          console.log(`🚨 PROBLEMA: Usuário ainda está no plano FREE após checkout!`);
        }
      }
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

checkRecentCheckouts();