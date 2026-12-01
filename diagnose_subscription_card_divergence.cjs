#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Variáveis de ambiente VITE_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórias');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function diagnoseSubscriptionCardDivergence() {
  console.log('🔍 Diagnosticando divergência entre cards do dashboard...');
  
  try {
    const testUserId = '8d6f8d6a-2318-43d4-9836-e6fd21243484';
    
    // 1. Verificar dados da função unificada
    console.log('\n📊 1. Dados da função unificada (get_unified_dashboard_metrics):');
    
    const { data: unifiedData, error: unifiedError } = await supabase.rpc('get_unified_dashboard_metrics', { 
      p_user_id: testUserId 
    });
    
    if (unifiedError) {
      console.log('❌ Erro na função unificada:', unifiedError.message);
    } else {
      console.log('✅ Função unificada funcionando');
      
      if (unifiedData?.billing_cycle) {
        console.log('   Ciclo de cobrança:');
        console.log('   - Início:', unifiedData.billing_cycle.start);
        console.log('   - Fim:', unifiedData.billing_cycle.end);
        console.log('   - Próxima cobrança:', unifiedData.billing_cycle.next_billing_date);
        console.log('   - Dias restantes:', unifiedData.billing_cycle.days_remaining);
        console.log('   - Progresso:', unifiedData.billing_cycle.progress_percentage + '%');
        console.log('   - Ativo:', unifiedData.billing_cycle.is_active);
      }
      
      if (unifiedData?.financial) {
        console.log('   Informações financeiras:');
        console.log('   - Status cobrança:', unifiedData.financial.billing_status);
        console.log('   - Valor plano:', unifiedData.financial.current_plan_value);
        console.log('   - Último pagamento:', unifiedData.financial.last_payment_date);
      }
    }
    
    // 2. Verificar dados diretos das tabelas
    console.log('\n📋 2. Dados diretos das tabelas:');
    
    // Verificar plan_limits
    const { data: planLimits, error: planError } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', testUserId)
      .order('updated_at', { ascending: false })
      .limit(1)
      .single();
    
    if (planError) {
      console.log('❌ Erro ao buscar plan_limits:', planError.message);
    } else {
      console.log('✅ plan_limits encontrado:');
      console.log('   - Início do período:', planLimits.current_period_start);
      console.log('   - Fim do período:', planLimits.current_period_end);
      console.log('   - Atualizado em:', planLimits.updated_at);
      
      // Calcular dias restantes manualmente
      const now = new Date();
      const endDate = new Date(planLimits.current_period_end);
      const daysRemaining = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));
      console.log('   - Dias restantes (calculado):', daysRemaining);
    }
    
    // Verificar subscriptions
    const { data: subscription, error: subError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', testUserId)
      .single();
    
    if (subError) {
      console.log('❌ Erro ao buscar subscription:', subError.message);
    } else {
      console.log('✅ subscription encontrada:');
      console.log('   - Status:', subscription.status);
      console.log('   - Período atual início:', subscription.current_period_start);
      console.log('   - Período atual fim:', subscription.current_period_end);
      console.log('   - Criada em:', subscription.created_at);
      console.log('   - Atualizada em:', subscription.updated_at);
      
      // Calcular dias restantes da subscription
      if (subscription.current_period_end) {
        const now = new Date();
        const endDate = new Date(subscription.current_period_end);
        const daysRemaining = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));
        console.log('   - Dias restantes (subscription):', daysRemaining);
      }
    }
    
    // Verificar stripe_payments
    const { data: stripePayments, error: stripeError } = await supabase
      .from('stripe_payments')
      .select('*')
      .eq('user_id', testUserId)
      .order('created_at', { ascending: false })
      .limit(5);
    
    if (stripeError) {
      console.log('⚠️ Erro ao buscar stripe_payments:', stripeError.message);
    } else {
      console.log('✅ stripe_payments encontrados:', stripePayments?.length || 0);
      if (stripePayments && stripePayments.length > 0) {
        const lastPayment = stripePayments[0];
        console.log('   - Último pagamento:', lastPayment.created_at);
        console.log('   - Status:', lastPayment.status);
        console.log('   - Valor:', lastPayment.amount_total);
      }
    }
    
    // 3. Comparar datas e identificar divergências
    console.log('\n🔍 3. Análise de divergências:');
    
    const now = new Date();
    console.log('   Data atual:', now.toISOString());
    
    // Comparar datas entre plan_limits e subscription
    if (planLimits && subscription) {
      const planLimitsEnd = new Date(planLimits.current_period_end);
      const subscriptionEnd = new Date(subscription.current_period_end);
      
      console.log('\n📅 Comparação de datas:');
      console.log('   plan_limits.current_period_end:', planLimits.current_period_end);
      console.log('   subscription.current_period_end:', subscription.current_period_end);
      
      const timeDiff = Math.abs(planLimitsEnd - subscriptionEnd);
      const daysDiff = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
      
      if (daysDiff > 0) {
        console.log('⚠️ DIVERGÊNCIA ENCONTRADA!');
        console.log('   Diferença entre datas:', daysDiff, 'dias');
        console.log('   plan_limits mais recente:', planLimits.updated_at);
        console.log('   subscription mais recente:', subscription.updated_at);
      } else {
        console.log('✅ Datas consistentes entre tabelas');
      }
    }
    
    // 4. Verificar qual card está usando qual fonte
    console.log('\n🎯 4. Identificando fontes de dados dos cards:');
    
    console.log('   Card "Sua Assinatura":');
    console.log('   - Provavelmente usa: subscription.current_period_end');
    console.log('   - Data mostrada: "17 de julho de 2025"');
    
    console.log('   Card "Resumo do Plano":');
    console.log('   - Provavelmente usa: plan_limits.current_period_end');
    console.log('   - Dias mostrados: "13 dias restantes"');
    
    // Verificar se 17 de julho corresponde aos dados
    const july17 = new Date('2025-07-17');
    const daysToJuly17 = Math.ceil((july17 - now) / (1000 * 60 * 60 * 24));
    console.log('   Dias até 17 de julho de 2025:', daysToJuly17);
    
    // 5. Recomendações para correção
    console.log('\n💡 5. Recomendações para correção:');
    
    if (planLimits && subscription) {
      const planLimitsEnd = new Date(planLimits.current_period_end);
      const subscriptionEnd = new Date(subscription.current_period_end);
      
      if (planLimitsEnd > subscriptionEnd) {
        console.log('✅ plan_limits tem data mais recente - usar como fonte principal');
        console.log('   Ação: Atualizar card "Sua Assinatura" para usar plan_limits');
      } else if (subscriptionEnd > planLimitsEnd) {
        console.log('✅ subscription tem data mais recente - usar como fonte principal');
        console.log('   Ação: Atualizar plan_limits com dados da subscription');
      } else {
        console.log('✅ Datas iguais - verificar formatação nos cards');
      }
    }
    
    console.log('\n🔧 Próximos passos:');
    console.log('1. Identificar qual card está usando dados incorretos');
    console.log('2. Migrar ambos os cards para usar a função unificada');
    console.log('3. Garantir que todos usem a mesma fonte de dados');
    console.log('4. Testar consistência após correção');
    
    console.log('\n✨ Diagnóstico concluído!');
    
  } catch (error) {
    console.error('❌ Erro no diagnóstico:', error);
  }
}

diagnoseSubscriptionCardDivergence();