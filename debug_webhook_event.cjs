const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function debugWebhookEvent() {
  try {
    console.log('🔍 Analisando eventos de webhook recentes...');
    
    // Buscar eventos recentes de checkout.session.completed
    const { data: events, error } = await supabase
      .from('webhook_events')
      .select('*')
      .eq('event_type', 'checkout.session.completed')
      .order('created_at', { ascending: false })
      .limit(5);
    
    if (error) {
      console.error('❌ Erro ao buscar eventos:', error);
      return;
    }
    
    if (!events || events.length === 0) {
      console.log('⚠️ Nenhum evento checkout.session.completed encontrado');
      return;
    }
    
    console.log(`📊 Encontrados ${events.length} eventos recentes:`);
    
    for (const event of events) {
      console.log('\n' + '='.repeat(80));
      console.log(`📅 Data: ${event.created_at}`);
      console.log(`🆔 Event ID: ${event.event_id}`);
      
      const eventData = event.event_data;
      const session = eventData.object;
      
      console.log(`\n📋 Dados da sessão:`);
      console.log(`- Session ID: ${session.id}`);
      console.log(`- Customer ID: ${session.customer}`);
      console.log(`- Subscription ID: ${session.subscription}`);
      console.log(`- Client Reference ID: ${session.client_reference_id}`);
      console.log(`- Status: ${session.status}`);
      console.log(`- Payment Status: ${session.payment_status}`);
      console.log(`- Mode: ${session.mode}`);
      
      // Verificar se há invoice associada
      if (session.invoice) {
        console.log(`- Invoice ID: ${session.invoice}`);
      }
      
      // Verificar se o usuário existe no banco
      if (session.client_reference_id) {
        const { data: user, error: userError } = await supabase
          .from('users')
          .select('id, email, plan_id, stripe_customer_id, stripe_subscription_id, subscription_status')
          .eq('id', session.client_reference_id)
          .single();
        
        if (userError) {
          console.log(`❌ Erro ao buscar usuário: ${userError.message}`);
        } else if (user) {
          console.log(`\n👤 Dados do usuário:`);
          console.log(`- Email: ${user.email}`);
          console.log(`- Plan ID atual: ${user.plan_id}`);
          console.log(`- Stripe Customer ID: ${user.stripe_customer_id}`);
          console.log(`- Stripe Subscription ID: ${user.stripe_subscription_id}`);
          console.log(`- Status da assinatura: ${user.subscription_status}`);
          
          // Buscar nome do plano atual
          const { data: plan, error: planError } = await supabase
            .from('plans')
            .select('code, name')
            .eq('id', user.plan_id)
            .single();
          
          if (!planError && plan) {
            console.log(`- Plano atual: ${plan.code} (${plan.name})`);
          }
        } else {
          console.log(`❌ Usuário não encontrado com ID: ${session.client_reference_id}`);
        }
      }
    }
    
    // Verificar configuração dos price IDs
    console.log('\n' + '='.repeat(80));
    console.log('🔧 Configuração dos Price IDs:');
    console.log(`- STRIPE_START_PRICE_ID: ${process.env.STRIPE_START_PRICE_ID}`);
    console.log(`- STRIPE_PRO_PRICE_ID: ${process.env.STRIPE_PRO_PRICE_ID}`);
    console.log(`- STRIPE_SUPER_PLUS_PRICE_ID: ${process.env.STRIPE_SUPER_PLUS_PRICE_ID}`);
    
    // Verificar planos no banco de dados
    const { data: plans, error: plansError } = await supabase
      .from('plans')
      .select('id, code, name')
      .order('code');
    
    if (!plansError && plans) {
      console.log('\n📋 Planos disponíveis no banco:');
      plans.forEach(plan => {
        console.log(`- ${plan.code}: ${plan.name} (ID: ${plan.id})`);
      });
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

debugWebhookEvent();