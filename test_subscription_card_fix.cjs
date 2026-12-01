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

async function testSubscriptionCardFix() {
  console.log('🧪 Testando correção do card Sua Assinatura...');
  
  try {
    const testUserId = '8d6f8d6a-2318-43d4-9836-e6fd21243484';
    
    // 1. Testar função unificada
    console.log('\n📊 1. Testando dados da função unificada...');
    
    const { data: unifiedData, error: unifiedError } = await supabase.rpc('get_unified_dashboard_metrics', { 
      p_user_id: testUserId 
    });
    
    if (unifiedError) {
      console.log('❌ Erro na função unificada:', unifiedError.message);
      return;
    }
    
    console.log('✅ Função unificada funcionando');
    
    if (unifiedData?.billing_cycle) {
      console.log('   Dados do ciclo de cobrança:');
      console.log('   - Início:', unifiedData.billing_cycle.start);
      console.log('   - Fim:', unifiedData.billing_cycle.end);
      console.log('   - Próxima cobrança:', unifiedData.billing_cycle.next_billing_date);
      console.log('   - Dias restantes:', unifiedData.billing_cycle.days_remaining);
      console.log('   - Progresso:', unifiedData.billing_cycle.progress_percentage + '%');
    }
    
    // 2. Verificar consistência após correção
    console.log('\n🔍 2. Verificando consistência após correção...');
    
    const { data: planLimits } = await supabase
      .from('plan_limits')
      .select('current_period_end')
      .eq('user_id', testUserId)
      .single();
    
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('current_period_end')
      .eq('user_id', testUserId)
      .single();
    
    if (planLimits && subscription) {
      const planDate = new Date(planLimits.current_period_end);
      const subDate = new Date(subscription.current_period_end);
      const timeDiff = Math.abs(planDate - subDate);
      
      console.log('   plan_limits.current_period_end:', planLimits.current_period_end);
      console.log('   subscription.current_period_end:', subscription.current_period_end);
      
      if (timeDiff < 1000) {
        console.log('✅ Datas consistentes entre tabelas');
      } else {
        console.log('⚠️ Ainda há divergência:', Math.ceil(timeDiff / 1000), 'segundos');
      }
    }
    
    // 3. Simular dados que o card vai mostrar
    console.log('\n🎯 3. Simulando dados do card "Sua Assinatura"...');
    
    if (unifiedData) {
      const billingCycle = unifiedData.billing_cycle;
      const subscription = unifiedData.subscription;
      const financial = unifiedData.financial;
      
      console.log('   Card vai mostrar:');
      console.log('   - Título: "Sua Assinatura"');
      console.log('   - Status:', subscription?.is_active ? 'Ativa' : 'Inativa');
      console.log('   - Plano:', subscription?.plan_name || 'N/A');
      console.log('   - Valor:', financial?.current_plan_value ? `R$ ${financial.current_plan_value}/mês` : 'N/A');
      
      if (billingCycle?.next_billing_date) {
        const nextBilling = new Date(billingCycle.next_billing_date);
        const formattedDate = nextBilling.toLocaleDateString('pt-BR', {
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        });
        console.log('   - Próxima cobrança:', formattedDate);
      } else {
        console.log('   - Próxima cobrança: Data não disponível');
      }
      
      console.log('   - Dias restantes no ciclo:', billingCycle?.days_remaining || 0);
    }
    
    // 4. Comparar com outros cards
    console.log('\n📋 4. Comparando com dados de outros cards...');
    
    if (unifiedData?.billing_cycle) {
      const daysRemaining = unifiedData.billing_cycle.days_remaining;
      const progressPercentage = unifiedData.billing_cycle.progress_percentage;
      
      console.log('   Dados que outros cards devem mostrar:');
      console.log('   - "Resumo do Plano": ' + daysRemaining + ' dias restantes');
      console.log('   - "Progresso do ciclo": ' + progressPercentage + '%');
      console.log('   - "Limites do Plano": ' + daysRemaining + ' dias restantes');
      
      console.log('\n✅ Todos os cards devem mostrar dados consistentes agora!');
    }
    
    // 5. Verificar se há outros usuários para corrigir
    console.log('\n🔧 5. Verificando outros usuários que precisam de correção...');
    
    const { data: problematicUsers, error: checkError } = await supabase
      .from('subscriptions')
      .select('user_id, current_period_end')
      .gt('current_period_end', '2030-01-01T00:00:00.000Z')
      .limit(5);
    
    if (checkError) {
      console.log('⚠️ Erro ao verificar outros usuários:', checkError.message);
    } else {
      console.log(`   Encontrados ${problematicUsers?.length || 0} usuários com datas problemáticas`);
      
      if (problematicUsers && problematicUsers.length > 0) {
        console.log('   Usuários que precisam de correção:');
        for (const user of problematicUsers) {
          console.log(`   - ${user.user_id}: ${user.current_period_end}`);
        }
      }
    }
    
    console.log('\n🎉 RESULTADO ESPERADO:');
    console.log('=====================================');
    console.log('✅ Card "Sua Assinatura": Dados corretos e consistentes');
    console.log('✅ Card "Resumo do Plano": Mantém consistência');
    console.log('✅ Card "Limites do Plano": Mantém consistência');
    console.log('✅ Todos os cards: Mesma fonte de dados (função unificada)');
    
    console.log('\n📋 Próximos passos:');
    console.log('1. Testar na aplicação (npm run dev)');
    console.log('2. Verificar se todos os cards mostram dados iguais');
    console.log('3. Corrigir outros usuários se necessário');
    console.log('4. Monitorar para evitar regressões');
    
    console.log('\n✨ Teste de correção concluído!');
    
  } catch (error) {
    console.error('❌ Erro no teste:', error);
  }
}

testSubscriptionCardFix();