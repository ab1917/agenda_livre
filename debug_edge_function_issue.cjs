const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function debugEdgeFunctionIssue() {
  try {
    console.log('🔍 Debugando problema da Edge Function...');
    console.log('=' .repeat(60));
    
    // Verificar o evento mais recente que foi registrado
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
    
    console.log('📋 Evento mais recente:');
    console.log('- ID:', recentEvent.event_id);
    console.log('- Type:', recentEvent.event_type);
    console.log('- Created:', recentEvent.created_at);
    
    // Analisar os dados do evento
    const eventData = recentEvent.event_data;
    const sessionData = eventData?.object;
    
    if (!sessionData) {
      console.log('❌ Dados da sessão não encontrados no evento');
      return;
    }
    
    console.log('\n💳 Dados da sessão:');
    console.log('- Session ID:', sessionData.id);
    console.log('- Status:', sessionData.status);
    console.log('- Payment Status:', sessionData.payment_status);
    console.log('- Client Reference ID:', sessionData.client_reference_id);
    console.log('- Customer ID:', sessionData.customer);
    console.log('- Subscription ID:', sessionData.subscription);
    
    // Verificar se todos os dados necessários estão presentes
    const hasRequiredData = (
      sessionData.customer &&
      sessionData.subscription &&
      sessionData.client_reference_id
    );
    
    console.log('\n🔍 Verificação dos dados necessários:');
    console.log('- Customer ID presente:', !!sessionData.customer);
    console.log('- Subscription ID presente:', !!sessionData.subscription);
    console.log('- Client Reference ID presente:', !!sessionData.client_reference_id);
    console.log('- Todos os dados necessários:', hasRequiredData);
    
    if (!hasRequiredData) {
      console.log('\n❌ PROBLEMA: Dados insuficientes na sessão!');
      console.log('💡 A Edge Function não processará este evento por falta de dados.');
      return;
    }
    
    // Verificar se o usuário existe
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('id, email')
      .eq('id', sessionData.client_reference_id)
      .single();
    
    if (userError) {
      console.log('\n❌ PROBLEMA: Usuário não encontrado!');
      console.log('- Error:', userError.message);
      console.log('💡 A Edge Function não pode processar sem usuário válido.');
      return;
    }
    
    console.log('\n👤 Usuário encontrado:', user.email);
    
    // Simular o que a Edge Function deveria fazer
    console.log('\n🔧 Simulando lógica da Edge Function...');
    
    // 1. Verificar se há subscription ID no Stripe (simulado)
    if (!sessionData.subscription) {
      console.log('❌ Subscription ID não encontrado na sessão');
      return;
    }
    
    console.log('✅ Subscription ID encontrado:', sessionData.subscription);
    
    // 2. Simular busca da subscription no Stripe
    console.log('\n🔍 Simulando busca da subscription no Stripe...');
    console.log('💡 A Edge Function deveria fazer: stripe.subscriptions.retrieve("' + sessionData.subscription + '")');
    
    // 3. Verificar mapeamento de price_id
    console.log('\n🔍 Verificando variáveis de ambiente para mapeamento de preços...');
    const startPriceId = process.env.STRIPE_START_PRICE_ID;
    const proPriceId = process.env.STRIPE_PRO_PRICE_ID;
    const superPlusPriceId = process.env.STRIPE_SUPER_PLUS_PRICE_ID;
    
    console.log('- STRIPE_START_PRICE_ID:', startPriceId || 'NÃO DEFINIDO');
    console.log('- STRIPE_PRO_PRICE_ID:', proPriceId || 'NÃO DEFINIDO');
    console.log('- STRIPE_SUPER_PLUS_PRICE_ID:', superPlusPriceId || 'NÃO DEFINIDO');
    
    if (!startPriceId) {
      console.log('\n❌ PROBLEMA CRÍTICO: STRIPE_START_PRICE_ID não está definido!');
      console.log('💡 A Edge Function não consegue mapear o price_id para o plano correto.');
      console.log('🔧 Solução: Definir as variáveis de ambiente no Supabase.');
    }
    
    // 4. Verificar se o plano START existe
    const { data: startPlan, error: planError } = await supabase
      .from('plans')
      .select('id, code, name')
      .eq('code', 'START')
      .single();
    
    if (planError) {
      console.log('\n❌ PROBLEMA: Plano START não encontrado!');
      console.log('- Error:', planError.message);
      return;
    }
    
    console.log('\n✅ Plano START encontrado:', startPlan.name, '(ID:', startPlan.id + ')');
    
    // 5. Verificar assinatura atual do usuário
    const { data: currentSub, error: subError } = await supabase
      .from('subscriptions')
      .select('id, plan_id, status, stripe_customer_id, stripe_subscription_id')
      .eq('user_id', user.id)
      .single();
    
    if (subError) {
      console.log('\n❌ PROBLEMA: Assinatura do usuário não encontrada!');
      console.log('- Error:', subError.message);
      return;
    }
    
    console.log('\n📋 Assinatura atual do usuário:');
    console.log('- ID:', currentSub.id);
    console.log('- Plan ID:', currentSub.plan_id);
    console.log('- Status:', currentSub.status);
    console.log('- Stripe Customer:', currentSub.stripe_customer_id);
    console.log('- Stripe Subscription:', currentSub.stripe_subscription_id);
    
    // 6. Verificar se precisa atualizar
    const needsUpdate = (
      sessionData.payment_status === 'paid' &&
      sessionData.status === 'complete' &&
      currentSub.plan_id !== startPlan.id
    );
    
    console.log('\n🔍 Análise da necessidade de atualização:');
    console.log('- Payment Status é "paid":', sessionData.payment_status === 'paid');
    console.log('- Session Status é "complete":', sessionData.status === 'complete');
    console.log('- Plano atual é diferente de START:', currentSub.plan_id !== startPlan.id);
    console.log('- PRECISA ATUALIZAR:', needsUpdate);
    
    if (!needsUpdate) {
      console.log('\n✅ Não precisa atualizar - usuário já está no plano correto ou pagamento não confirmado.');
    } else {
      console.log('\n🚨 DEVERIA ATUALIZAR mas não atualizou!');
      console.log('💡 Isso indica que há um problema na Edge Function.');
    }
    
    // 7. Verificar se há função RPC para criar limites
    console.log('\n🔍 Verificando função RPC create_plan_limits_for_user...');
    const { data: rpcResult, error: rpcError } = await supabase
      .rpc('create_plan_limits_for_user', {
        p_user_id: user.id,
        p_plan_id: startPlan.id
      });
    
    if (rpcError) {
      console.log('❌ Função RPC não encontrada ou com erro:', rpcError.message);
      console.log('💡 Isso pode ser parte do problema da Edge Function.');
    } else {
      console.log('✅ Função RPC funcionando corretamente');
    }
    
    console.log('\n' + '=' .repeat(60));
    console.log('📊 RESUMO DO DIAGNÓSTICO:');
    
    const issues = [];
    if (!startPriceId) issues.push('Variáveis de ambiente de preços não definidas');
    if (rpcError) issues.push('Função RPC create_plan_limits_for_user com problema');
    if (needsUpdate) issues.push('Evento deveria ter atualizado mas não atualizou');
    
    if (issues.length === 0) {
      console.log('✅ Nenhum problema crítico detectado');
      console.log('💡 A Edge Function pode estar funcionando corretamente');
    } else {
      console.log('❌ Problemas detectados:');
      issues.forEach((issue, index) => {
        console.log(`   ${index + 1}. ${issue}`);
      });
    }
    
    console.log('\n💡 Próximos passos recomendados:');
    console.log('1. Verificar variáveis de ambiente no Supabase');
    console.log('2. Verificar logs da Edge Function no dashboard');
    console.log('3. Fazer redeploy da Edge Function se necessário');
    console.log('4. Testar com um checkout real');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

debugEdgeFunctionIssue();