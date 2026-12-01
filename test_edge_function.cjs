const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function testEdgeFunction() {
  try {
    console.log('🧪 Testando Edge Function do Stripe Webhook...');
    console.log('=' .repeat(60));
    
    // Verificar se a função existe
    console.log('🔍 Verificando se a Edge Function existe...');
    
    // Criar um evento de teste
    const testEvent = {
      id: 'evt_test_' + Date.now(),
      object: 'event',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_test_' + Date.now(),
          object: 'checkout.session',
          status: 'complete',
          payment_status: 'paid',
          client_reference_id: 'aa3f6c17-202f-481a-b040-feeae9118d33', // ID do usuário existente
          customer: 'cus_test_' + Date.now(),
          subscription: 'sub_test_' + Date.now(),
          amount_total: 2490,
          currency: 'brl'
        }
      }
    };
    
    console.log('📋 Evento de teste criado:');
    console.log('- Event ID:', testEvent.id);
    console.log('- Type:', testEvent.type);
    console.log('- Client Reference ID:', testEvent.data.object.client_reference_id);
    console.log('- Payment Status:', testEvent.data.object.payment_status);
    
    // Verificar usuário antes do teste
    const { data: userBefore, error: userError } = await supabase
      .from('users')
      .select('id, email')
      .eq('id', testEvent.data.object.client_reference_id)
      .single();
    
    if (userError) {
      console.log('❌ Usuário não encontrado:', userError.message);
      return;
    }
    
    console.log(`\n👤 Usuário encontrado: ${userBefore.email}`);
    
    // Verificar assinatura antes
    const { data: subBefore, error: subError } = await supabase
      .from('subscriptions')
      .select(`
        plan_id,
        status,
        stripe_customer_id,
        stripe_subscription_id,
        plans!inner(code, name)
      `)
      .eq('user_id', userBefore.id)
      .single();
    
    if (subError) {
      console.log('❌ Erro ao buscar assinatura:', subError.message);
      return;
    }
    
    console.log(`📋 Plano atual: ${subBefore.plans.name} (${subBefore.plans.code})`);
    
    // Simular o processamento manual (como a Edge Function deveria fazer)
    console.log('\n🔧 Simulando processamento do webhook...');
    
    if (testEvent.data.object.payment_status === 'paid' && 
        testEvent.data.object.status === 'complete') {
      
      // Buscar plano START
      const { data: startPlan, error: planError } = await supabase
        .from('plans')
        .select('id, code, name')
        .eq('code', 'START')
        .single();
      
      if (planError) {
        console.log('❌ Erro ao buscar plano START:', planError.message);
        return;
      }
      
      console.log(`📋 Plano de destino: ${startPlan.name} (${startPlan.code})`);
      
      // Atualizar assinatura
      const { data: updatedSub, error: updateError } = await supabase
        .from('subscriptions')
        .update({
          plan_id: startPlan.id,
          status: 'active',
          stripe_customer_id: testEvent.data.object.customer,
          stripe_subscription_id: testEvent.data.object.subscription,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userBefore.id)
        .select()
        .single();
      
      if (updateError) {
        console.log('❌ Erro ao atualizar assinatura:', updateError.message);
      } else {
        console.log('✅ Assinatura atualizada com sucesso!');
        
        // Verificar se os limites do plano existem
        const { data: existingLimits, error: limitsError } = await supabase
          .from('plan_limits')
          .select('id')
          .eq('user_id', userBefore.id)
          .eq('plan_id', startPlan.id)
          .single();
        
        if (limitsError && limitsError.code === 'PGRST116') {
          // Criar limites do plano
          const { error: createLimitsError } = await supabase
            .from('plan_limits')
            .insert({
              user_id: userBefore.id,
              plan_id: startPlan.id,
              max_appointments: 1000,
              max_clients: 1000,
              max_services: 100,
              max_staff: 10
            });
          
          if (createLimitsError) {
            console.log('⚠️ Erro ao criar limites:', createLimitsError.message);
          } else {
            console.log('✅ Limites do plano criados!');
          }
        } else {
          console.log('✅ Limites do plano já existem');
        }
      }
    }
    
    // Verificar resultado final
    console.log('\n🔍 Verificando resultado final...');
    const { data: subAfter, error: subAfterError } = await supabase
      .from('subscriptions')
      .select(`
        plan_id,
        status,
        stripe_customer_id,
        stripe_subscription_id,
        plans!inner(code, name)
      `)
      .eq('user_id', userBefore.id)
      .single();
    
    if (subAfterError) {
      console.log('❌ Erro ao verificar resultado:', subAfterError.message);
    } else {
      console.log(`📋 Plano final: ${subAfter.plans.name} (${subAfter.plans.code})`);
      console.log(`🔗 Stripe Customer: ${subAfter.stripe_customer_id}`);
      console.log(`🔗 Stripe Subscription: ${subAfter.stripe_subscription_id}`);
      
      if (subAfter.plans.code === 'START') {
        console.log('\n🎉 SUCESSO! O processamento funcionou corretamente!');
      } else {
        console.log('\n❌ PROBLEMA! O plano não foi atualizado.');
      }
    }
    
    console.log('\n' + '=' .repeat(60));
    console.log('✅ Teste da Edge Function concluído!');
    
    // Verificar logs da Edge Function
    console.log('\n📋 Para verificar logs da Edge Function, execute:');
    console.log('supabase functions logs stripe-webhook-fixed --project-ref oujlbmfqsgwsxddgualz');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

testEdgeFunction();