const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Usar service role key para acesso completo
const supabase = createClient(
  process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL,
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function analyzeStripeWebhooks() {
  console.log('🔍 Analisando webhooks do Stripe para extrair histórico de pagamentos...\n');
  
  try {
    // 1. Verificar se existe tabela de webhooks do Stripe
    console.log('1. Verificando tabelas disponíveis...');
    
    // Buscar por tabelas relacionadas ao Stripe
    const { data: tables, error: tablesError } = await supabase
      .rpc('get_table_names');
    
    if (tablesError) {
      console.log('⚠️  Não foi possível listar tabelas via RPC, tentando busca direta...');
      
      // Tentar buscar tabelas conhecidas do Stripe
      const possibleTables = [
        'stripe_webhooks',
        'stripe_events', 
        'webhook_events',
        'stripe_webhook_events',
        'payment_webhooks',
        'stripe_logs'
      ];
      
      for (const tableName of possibleTables) {
        try {
          const { data, error } = await supabase
            .from(tableName)
            .select('*')
            .limit(1);
          
          if (!error) {
            console.log(`✅ Encontrada tabela: ${tableName}`);
            
            // Analisar conteúdo da tabela
            const { data: allData, error: allError } = await supabase
              .from(tableName)
              .select('*')
              .limit(10);
            
            if (!allError && allData) {
              console.log(`\n📊 Conteúdo da tabela ${tableName}:`);
              console.log(`   Total de registros: ${allData.length}`);
              
              if (allData.length > 0) {
                console.log('   Estrutura do primeiro registro:');
                const firstRecord = allData[0];
                Object.keys(firstRecord).forEach(key => {
                  const value = firstRecord[key];
                  const type = typeof value;
                  const preview = type === 'string' && value.length > 50 
                    ? value.substring(0, 50) + '...' 
                    : value;
                  console.log(`     ${key}: ${type} = ${preview}`);
                });
                
                // Procurar por eventos de pagamento
                const paymentEvents = allData.filter(record => {
                  const eventType = record.event_type || record.type || '';
                  return eventType.includes('payment') || 
                         eventType.includes('invoice') || 
                         eventType.includes('subscription');
                });
                
                console.log(`\n💳 Eventos relacionados a pagamentos: ${paymentEvents.length}`);
                paymentEvents.forEach((event, i) => {
                  console.log(`   ${i + 1}. Tipo: ${event.event_type || event.type}`);
                  console.log(`      Data: ${event.created_at || event.created}`);
                  if (event.data) {
                    try {
                      const eventData = typeof event.data === 'string' 
                        ? JSON.parse(event.data) 
                        : event.data;
                      console.log(`      Dados: ${JSON.stringify(eventData).substring(0, 100)}...`);
                    } catch (e) {
                      console.log(`      Dados: ${event.data.toString().substring(0, 100)}...`);
                    }
                  }
                  console.log('');
                });
              }
            }
          }
        } catch (e) {
          // Tabela não existe, continuar
        }
      }
    } else {
      console.log('✅ Tabelas disponíveis:', tables);
    }
    
    // 2. Verificar tabela stripe_payments existente
    console.log('\n2. Verificando tabela stripe_payments atual...');
    
    const { data: stripePayments, error: paymentsError } = await supabase
      .from('stripe_payments')
      .select('*')
      .limit(10);
    
    if (paymentsError) {
      console.log('⚠️  Tabela stripe_payments não encontrada ou erro:', paymentsError.message);
    } else {
      console.log(`✅ Tabela stripe_payments encontrada com ${stripePayments?.length || 0} registros`);
      
      if (stripePayments && stripePayments.length > 0) {
        console.log('\n📋 Pagamentos existentes:');
        stripePayments.forEach((payment, i) => {
          console.log(`   ${i + 1}. User: ${payment.user_id}`);
          console.log(`      Amount: R$ ${(payment.amount_cents / 100).toFixed(2)}`);
          console.log(`      Date: ${payment.payment_date}`);
          console.log(`      Status: ${payment.status}`);
          console.log(`      Plan: ${payment.plan_name}`);
          console.log('');
        });
      }
    }
    
    // 3. Verificar subscriptions e plan_limits
    console.log('\n3. Verificando dados de assinatura...');
    
    const { data: subscriptions, error: subError } = await supabase
      .from('subscriptions')
      .select('*')
      .limit(5);
    
    const { data: planLimits, error: limitsError } = await supabase
      .from('plan_limits')
      .select('*')
      .limit(5);
    
    console.log(`📊 Subscriptions: ${subscriptions?.length || 0} registros`);
    console.log(`📊 Plan Limits: ${planLimits?.length || 0} registros`);
    
    // 4. Buscar por dados de usuários que podem ter pagamentos
    console.log('\n4. Buscando usuários com possíveis pagamentos...');
    
    const { data: users, error: usersError } = await supabase
      .from('profiles')
      .select('*')
      .limit(10);
    
    if (!usersError && users) {
      console.log(`👥 Encontrados ${users.length} usuários`);
      
      // Para cada usuário, verificar se há dados de pagamento em alguma tabela
      for (const user of users.slice(0, 3)) { // Limitar a 3 usuários para teste
        console.log(`\n🔍 Analisando usuário: ${user.id}`);
        console.log(`   Email: ${user.email || 'N/A'}`);
        console.log(`   Nome: ${user.full_name || 'N/A'}`);
        console.log(`   Criado: ${user.created_at}`);
        
        // Verificar se há plan_limits para este usuário
        const userPlanLimits = planLimits?.find(pl => pl.user_id === user.id);
        if (userPlanLimits) {
          console.log(`   ✅ Plan Limits encontrado:`);
          console.log(`      Plan: ${userPlanLimits.plan_id}`);
          console.log(`      Period End: ${userPlanLimits.current_period_end}`);
          console.log(`      Created: ${userPlanLimits.created_at}`);
        }
        
        // Verificar se há subscription para este usuário
        const userSubscription = subscriptions?.find(s => s.user_id === user.id);
        if (userSubscription) {
          console.log(`   ✅ Subscription encontrada:`);
          console.log(`      Plan: ${userSubscription.plan_id}`);
          console.log(`      Status: ${userSubscription.status}`);
          console.log(`      Stripe ID: ${userSubscription.stripe_subscription_id}`);
        }
      }
    }
    
    // 5. Sugestões de próximos passos
    console.log('\n🎯 PRÓXIMOS PASSOS RECOMENDADOS:');
    console.log('');
    
    if (stripePayments && stripePayments.length > 0) {
      console.log('✅ Já existem dados na tabela stripe_payments');
      console.log('   → Verificar se os dados estão completos e atualizados');
      console.log('   → Sincronizar com plan_limits se necessário');
    } else {
      console.log('📋 Tabela stripe_payments vazia ou inexistente');
      console.log('   → Verificar se há dados de webhook para migrar');
      console.log('   → Configurar webhooks do Stripe se ainda não estiver ativo');
      console.log('   → Criar dados de teste para desenvolvimento');
    }
    
    if (planLimits && planLimits.length > 0) {
      console.log('');
      console.log('✅ Dados de plan_limits encontrados');
      console.log('   → Usar estes dados como base para cálculos de ciclo');
      console.log('   → Verificar se as datas estão corretas');
    }
    
    console.log('');
    console.log('🔧 AÇÕES SUGERIDAS:');
    console.log('1. Se há dados de webhook: migrar para stripe_payments');
    console.log('2. Se há plan_limits: usar como fonte de verdade para datas');
    console.log('3. Configurar webhooks do Stripe para capturar novos pagamentos');
    console.log('4. Testar fluxo completo com dados reais');
    
  } catch (error) {
    console.error('❌ Erro durante análise:', error);
  }
}

// Executar a função
analyzeStripeWebhooks();