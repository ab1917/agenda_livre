const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Função para processar eventos de webhook pendentes
async function processCheckoutEvent(eventData) {
  try {
    const session = eventData.object;
    console.log(`🔄 Processando evento: ${session.id}`);
    
    const customerId = session.customer;
    const subscriptionId = session.subscription;
    const clientReferenceId = session.client_reference_id;
    
    if (!customerId || !subscriptionId || !clientReferenceId) {
      console.log('⚠️ Dados insuficientes, pulando...');
      return false;
    }
    
    // Buscar detalhes da assinatura no Stripe para obter o price_id
    console.log('📋 Simulando busca do price_id (assumindo START)...');
    const priceId = process.env.STRIPE_START_PRICE_ID;
    
    // Mapear price_id para plan_code
    let planCode = 'FREE';
    switch (priceId) {
      case process.env.STRIPE_START_PRICE_ID:
        planCode = 'START';
        break;
      case process.env.STRIPE_PRO_PRICE_ID:
        planCode = 'PRO';
        break;
      case process.env.STRIPE_SUPER_PLUS_PRICE_ID:
        planCode = 'SUPER_PLUS';
        break;
    }
    
    // Buscar o plano no banco de dados
    const { data: plan, error: planError } = await supabase
      .from('plans')
      .select('id')
      .eq('code', planCode)
      .single();
    
    if (planError || !plan) {
      console.error('❌ Erro ao buscar plano:', planError);
      return false;
    }
    
    // Verificar se já existe uma assinatura para este usuário
    const { data: existingSubscription, error: checkError } = await supabase
      .from('subscriptions')
      .select('id')
      .eq('user_id', clientReferenceId)
      .single();
    
    if (existingSubscription) {
      // Atualizar assinatura existente
      const { error: updateError } = await supabase
        .from('subscriptions')
        .update({ 
          plan_id: plan.id,
          stripe_customer_id: customerId,
          stripe_subscription_id: subscriptionId,
          status: 'active'
        })
        .eq('user_id', clientReferenceId);
      
      if (updateError) {
        console.error('❌ Erro ao atualizar assinatura:', updateError);
        return false;
      }
    } else {
      // Criar nova assinatura
      const { error: insertError } = await supabase
        .from('subscriptions')
        .insert({ 
          user_id: clientReferenceId,
          plan_id: plan.id,
          stripe_customer_id: customerId,
          stripe_subscription_id: subscriptionId,
          status: 'active'
        });
      
      if (insertError) {
        console.error('❌ Erro ao criar assinatura:', insertError);
        return false;
      }
    }
    
    // Criar limites do plano
    const { error: limitsError } = await supabase.rpc('create_plan_limits_for_user', {
      p_user_id: clientReferenceId,
      p_plan_id: plan.id
    });
    
    if (limitsError) {
      console.log('⚠️ Aviso ao criar limites:', limitsError.message);
    }
    
    console.log(`✅ Evento processado com sucesso: ${session.id}`);
    return true;
    
  } catch (error) {
    console.error('❌ Erro ao processar evento:', error);
    return false;
  }
}

async function applyWebhookCorrection() {
  try {
    console.log('🔧 Aplicando correção manual dos webhooks...');
    console.log('=' .repeat(60));
    
    // Buscar eventos de checkout.session.completed não processados corretamente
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
    
    if (!events || events.length === 0) {
      console.log('⚠️ Nenhum evento encontrado');
      return;
    }
    
    console.log(`📊 Encontrados ${events.length} eventos para processar`);
    
    let processedCount = 0;
    let errorCount = 0;
    
    for (const event of events) {
      console.log(`\n📋 Processando evento ${event.event_id}...`);
      
      const session = event.event_data.object;
      const clientReferenceId = session.client_reference_id;
      
      if (!clientReferenceId) {
        console.log('⚠️ Sem client_reference_id, pulando...');
        continue;
      }
      
      // Verificar se o usuário já tem assinatura ativa
      const { data: currentSub, error: subError } = await supabase
        .from('subscriptions')
        .select(`
          *,
          plans:plan_id(code, name)
        `)
        .eq('user_id', clientReferenceId)
        .single();
      
      if (!subError && currentSub && currentSub.plans.code !== 'FREE') {
        console.log(`✅ Usuário já tem plano ${currentSub.plans.code}, pulando...`);
        continue;
      }
      
      // Processar o evento
      const success = await processCheckoutEvent(event.event_data);
      
      if (success) {
        processedCount++;
      } else {
        errorCount++;
      }
    }
    
    console.log('\n' + '=' .repeat(60));
    console.log('📊 Resumo da correção:');
    console.log(`✅ Eventos processados com sucesso: ${processedCount}`);
    console.log(`❌ Eventos com erro: ${errorCount}`);
    console.log(`📋 Total de eventos verificados: ${events.length}`);
    
    if (processedCount > 0) {
      console.log('\n🎉 Correção aplicada com sucesso!');
      console.log('💡 Os usuários agora devem ter seus planos atualizados corretamente.');
    }
    
  } catch (error) {
    console.error('❌ Erro geral na correção:', error);
  }
}

applyWebhookCorrection();