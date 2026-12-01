const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function fixRecentCheckout() {
  try {
    console.log('🔧 Corrigindo checkout recente...');
    console.log('=' .repeat(60));
    
    // Buscar evento específico que sabemos que tem dados válidos
    const { data: events, error } = await supabase
      .from('webhook_events')
      .select('*')
      .eq('event_type', 'checkout.session.completed')
      .eq('id', 23) // Evento que vimos ter dados válidos
      .limit(1);
    
    if (error || !events.length) {
      console.error('❌ Erro ao buscar eventos:', error);
      return;
    }
    
    const event = events[0];
    
    console.log(`🆔 Processando evento: ${event.id}`);
    console.log(`📅 Data: ${new Date(event.created_at).toLocaleString('pt-BR')}`);
    
    
    // Os dados da sessão estão em event.event_data.object
    const sessionData = event.event_data?.object;
    
    if (!sessionData) {
      console.log('❌ Dados da sessão não encontrados');
      return;
    }
    
    console.log(`👤 Client Reference ID: ${sessionData.client_reference_id}`);
    console.log(`💳 Customer ID: ${sessionData.customer}`);
    console.log(`📋 Subscription ID: ${sessionData.subscription}`);
    console.log(`💰 Payment Status: ${sessionData.payment_status}`);
    
    if (sessionData.payment_status !== 'paid') {
      console.log('⚠️ Pagamento não foi confirmado, pulando...');
      return;
    }
    
    if (!sessionData.client_reference_id) {
      console.log('⚠️ Sem client_reference_id, pulando...');
      return;
    }
    
    // Buscar usuário
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('id, email, name')
      .eq('id', sessionData.client_reference_id)
      .single();
    
    if (userError) {
      console.log(`❌ Erro ao buscar usuário: ${userError.message}`);
      return;
    }
    
    console.log(`\n👤 Usuário encontrado:`);
    console.log(`- ID: ${user.id}`);
    console.log(`- Email: ${user.email}`);
    console.log(`- Nome: ${user.name}`);
    
    // Buscar plano START
    const { data: startPlan, error: planError } = await supabase
      .from('plans')
      .select('*')
      .eq('code', 'START')
      .single();
    
    if (planError) {
      console.log(`❌ Erro ao buscar plano START: ${planError.message}`);
      return;
    }
    
    console.log(`\n📋 Plano START encontrado:`);
    console.log(`- ID: ${startPlan.id}`);
    console.log(`- Nome: ${startPlan.name}`);
    console.log(`- Preço: R$ ${startPlan.price}`);
    
    // Verificar se já existe assinatura
    const { data: existingSubscription, error: subError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .single();
    
    if (subError && subError.code !== 'PGRST116') {
      console.log(`❌ Erro ao buscar assinatura: ${subError.message}`);
      return;
    }
    
    if (existingSubscription) {
      console.log(`\n📋 Assinatura existente encontrada, atualizando...`);
      
      // Atualizar assinatura existente
      const { data: updatedSub, error: updateError } = await supabase
        .from('subscriptions')
        .update({
          plan_id: startPlan.id,
          status: 'active',
          stripe_customer_id: sessionData.customer,
          stripe_subscription_id: sessionData.subscription,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id)
        .select()
        .single();
      
      if (updateError) {
        console.log(`❌ Erro ao atualizar assinatura: ${updateError.message}`);
        return;
      }
      
      console.log(`✅ Assinatura atualizada com sucesso!`);
    } else {
      console.log(`\n📋 Criando nova assinatura...`);
      
      // Criar nova assinatura
      const { data: newSub, error: createError } = await supabase
        .from('subscriptions')
        .insert({
          user_id: user.id,
          plan_id: startPlan.id,
          status: 'active',
          stripe_customer_id: sessionData.customer,
          stripe_subscription_id: sessionData.subscription
        })
        .select()
        .single();
      
      if (createError) {
        console.log(`❌ Erro ao criar assinatura: ${createError.message}`);
        return;
      }
      
      console.log(`✅ Nova assinatura criada com sucesso!`);
    }
    
    // Verificar se existem limites do plano
    const { data: existingLimits, error: limitsError } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', user.id);
    
    if (limitsError) {
      console.log(`❌ Erro ao verificar limites: ${limitsError.message}`);
    } else if (!existingLimits.length) {
      console.log(`\n📊 Criando limites do plano START...`);
      
      // Criar limites do plano START
      const { error: limitsCreateError } = await supabase
        .from('plan_limits')
        .insert({
          user_id: user.id,
          plan_id: startPlan.id,
          max_appointments: 100,
          max_clients: 50,
          max_services: 20,
          max_automations: 5
        });
      
      if (limitsCreateError) {
        console.log(`❌ Erro ao criar limites: ${limitsCreateError.message}`);
      } else {
        console.log(`✅ Limites do plano criados com sucesso!`);
      }
    } else {
      console.log(`✅ Limites do plano já existem`);
    }
    
    // Verificar resultado final
    const { data: finalSubscription, error: finalError } = await supabase
      .from('subscriptions')
      .select(`
        *,
        plans!inner(id, name, code, price)
      `)
      .eq('user_id', user.id)
      .single();
    
    if (finalError) {
      console.log(`❌ Erro ao verificar resultado: ${finalError.message}`);
    } else {
      console.log(`\n🎉 RESULTADO FINAL:`);
      console.log(`- Usuário: ${user.email}`);
      console.log(`- Plano: ${finalSubscription.plans.name} (${finalSubscription.plans.code})`);
      console.log(`- Status: ${finalSubscription.status}`);
      console.log(`- Preço: R$ ${finalSubscription.plans.price}`);
      console.log(`- Stripe Customer: ${finalSubscription.stripe_customer_id}`);
      console.log(`- Stripe Subscription: ${finalSubscription.stripe_subscription_id}`);
    }
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ Correção concluída!');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

fixRecentCheckout();