const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Usar service role key para acesso completo
const supabase = createClient(
  process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL,
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function migrateStripeWebhookData() {
  console.log('🔄 Migrando dados dos webhooks do Stripe...\n');
  
  try {
    // 1. Primeiro, vamos identificar a tabela de webhooks
    console.log('1. Identificando tabela de webhooks...');
    
    let webhookTable = null;
    let webhookData = [];
    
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
          .limit(5);
        
        if (!error && data && data.length > 0) {
          console.log(`✅ Encontrada tabela: ${tableName} com ${data.length} registros`);
          webhookTable = tableName;
          
          // Buscar todos os dados da tabela
          const { data: allData, error: allError } = await supabase
            .from(tableName)
            .select('*')
            .order('created_at', { ascending: false })
            .limit(100);
          
          if (!allError) {
            webhookData = allData;
            break;
          }
        }
      } catch (e) {
        // Tabela não existe, continuar
      }
    }
    
    if (!webhookTable) {
      console.log('❌ Nenhuma tabela de webhooks encontrada');
      console.log('🔍 Vamos verificar se há dados em outras tabelas...');
      
      // Verificar se há dados de subscription ou plan_limits que possam ser usados
      await checkExistingSubscriptionData();
      return;
    }
    
    console.log(`\n📊 Analisando ${webhookData.length} eventos de webhook...`);
    
    // 2. Filtrar eventos relacionados a pagamentos
    const paymentEvents = webhookData.filter(event => {
      const eventType = event.event_type || event.type || '';
      return eventType.includes('payment_intent.succeeded') ||
             eventType.includes('invoice.payment_succeeded') ||
             eventType.includes('subscription.created') ||
             eventType.includes('subscription.updated') ||
             eventType.includes('customer.subscription');
    });
    
    console.log(`💳 Encontrados ${paymentEvents.length} eventos de pagamento`);
    
    if (paymentEvents.length === 0) {
      console.log('⚠️  Nenhum evento de pagamento encontrado nos webhooks');
      await checkExistingSubscriptionData();
      return;
    }
    
    // 3. Processar cada evento de pagamento
    console.log('\n🔄 Processando eventos de pagamento...');
    
    let migratedCount = 0;
    let errors = [];
    
    for (const event of paymentEvents) {
      try {
        console.log(`\n📋 Processando evento: ${event.event_type || event.type}`);
        console.log(`   ID: ${event.id}`);
        console.log(`   Data: ${event.created_at || event.created}`);
        
        // Extrair dados do evento
        let eventData;
        try {
          eventData = typeof event.data === 'string' 
            ? JSON.parse(event.data) 
            : event.data;
        } catch (e) {
          console.log(`   ⚠️  Erro ao parsear dados do evento: ${e.message}`);
          continue;
        }
        
        // Extrair informações relevantes
        const paymentInfo = extractPaymentInfo(event, eventData);
        
        if (!paymentInfo) {
          console.log('   ⚠️  Não foi possível extrair informações de pagamento');
          continue;
        }
        
        console.log(`   💰 Valor: R$ ${(paymentInfo.amountCents / 100).toFixed(2)}`);
        console.log(`   👤 Customer: ${paymentInfo.customerId}`);
        console.log(`   📅 Data: ${paymentInfo.paymentDate}`);
        
        // Tentar encontrar o usuário correspondente
        const userId = await findUserByStripeCustomer(paymentInfo.customerId);
        
        if (!userId) {
          console.log('   ⚠️  Usuário não encontrado para este customer');
          continue;
        }
        
        console.log(`   ✅ Usuário encontrado: ${userId}`);
        
        // Verificar se já existe um pagamento para este evento
        const { data: existingPayment } = await supabase
          .from('stripe_payments')
          .select('id')
          .eq('stripe_payment_intent_id', paymentInfo.paymentIntentId)
          .single();
        
        if (existingPayment) {
          console.log('   ℹ️  Pagamento já existe, pulando...');
          continue;
        }
        
        // Criar registro de pagamento
        const { error: insertError } = await supabase
          .from('stripe_payments')
          .insert({
            user_id: userId,
            stripe_payment_intent_id: paymentInfo.paymentIntentId,
            stripe_subscription_id: paymentInfo.subscriptionId,
            stripe_customer_id: paymentInfo.customerId,
            amount_cents: paymentInfo.amountCents,
            currency: paymentInfo.currency,
            status: 'succeeded',
            plan_name: paymentInfo.planName,
            billing_period: 'monthly',
            payment_date: paymentInfo.paymentDate,
            period_start: paymentInfo.periodStart,
            period_end: paymentInfo.periodEnd,
            next_billing_date: paymentInfo.nextBillingDate,
            stripe_metadata: { migrated_from_webhook: true, webhook_id: event.id }
          });
        
        if (insertError) {
          console.log(`   ❌ Erro ao inserir pagamento: ${insertError.message}`);
          errors.push({ event: event.id, error: insertError.message });
        } else {
          console.log('   ✅ Pagamento migrado com sucesso!');
          migratedCount++;
          
          // Atualizar plan_limits se necessário
          await updatePlanLimits(userId, paymentInfo);
        }
        
      } catch (error) {
        console.log(`   ❌ Erro ao processar evento: ${error.message}`);
        errors.push({ event: event.id, error: error.message });
      }
    }
    
    // 4. Resumo da migração
    console.log('\n📊 RESUMO DA MIGRAÇÃO:');
    console.log(`✅ Eventos processados: ${paymentEvents.length}`);
    console.log(`✅ Pagamentos migrados: ${migratedCount}`);
    console.log(`❌ Erros: ${errors.length}`);
    
    if (errors.length > 0) {
      console.log('\n❌ Detalhes dos erros:');
      errors.forEach((err, i) => {
        console.log(`   ${i + 1}. Evento ${err.event}: ${err.error}`);
      });
    }
    
    if (migratedCount > 0) {
      console.log('\n🎉 Migração concluída com sucesso!');
      console.log('🔄 Recomenda-se verificar os dados migrados e testar a aplicação.');
    }
    
  } catch (error) {
    console.error('❌ Erro durante migração:', error);
  }
}

// Função para extrair informações de pagamento do evento
function extractPaymentInfo(event, eventData) {
  const eventType = event.event_type || event.type;
  
  try {
    if (eventType.includes('payment_intent.succeeded')) {
      const paymentIntent = eventData.object || eventData;
      
      return {
        paymentIntentId: paymentIntent.id,
        customerId: paymentIntent.customer,
        amountCents: paymentIntent.amount,
        currency: paymentIntent.currency || 'brl',
        paymentDate: new Date(paymentIntent.created * 1000).toISOString(),
        subscriptionId: paymentIntent.metadata?.subscription_id,
        planName: paymentIntent.metadata?.plan_name || 'Plano Desconhecido',
        periodStart: paymentIntent.metadata?.period_start,
        periodEnd: paymentIntent.metadata?.period_end,
        nextBillingDate: paymentIntent.metadata?.next_billing_date
      };
    }
    
    if (eventType.includes('invoice.payment_succeeded')) {
      const invoice = eventData.object || eventData;
      
      return {
        paymentIntentId: invoice.payment_intent,
        customerId: invoice.customer,
        amountCents: invoice.amount_paid,
        currency: invoice.currency || 'brl',
        paymentDate: new Date(invoice.created * 1000).toISOString(),
        subscriptionId: invoice.subscription,
        planName: invoice.lines?.data?.[0]?.description || 'Plano Desconhecido',
        periodStart: invoice.period_start ? new Date(invoice.period_start * 1000).toISOString() : null,
        periodEnd: invoice.period_end ? new Date(invoice.period_end * 1000).toISOString() : null,
        nextBillingDate: invoice.next_payment_attempt ? new Date(invoice.next_payment_attempt * 1000).toISOString() : null
      };
    }
    
    return null;
  } catch (error) {
    console.log(`Erro ao extrair dados do evento: ${error.message}`);
    return null;
  }
}

// Função para encontrar usuário pelo customer ID do Stripe
async function findUserByStripeCustomer(customerId) {
  if (!customerId) return null;
  
  try {
    // Tentar encontrar na tabela subscriptions
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('user_id')
      .eq('stripe_customer_id', customerId)
      .single();
    
    if (subscription) {
      return subscription.user_id;
    }
    
    // Tentar encontrar em outras tabelas que possam ter customer_id
    // Adicionar outras buscas conforme necessário
    
    return null;
  } catch (error) {
    console.log(`Erro ao buscar usuário: ${error.message}`);
    return null;
  }
}

// Função para atualizar plan_limits
async function updatePlanLimits(userId, paymentInfo) {
  try {
    const { error } = await supabase
      .from('plan_limits')
      .upsert({
        user_id: userId,
        current_period_start: paymentInfo.periodStart,
        current_period_end: paymentInfo.periodEnd,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'user_id'
      });
    
    if (error) {
      console.log(`   ⚠️  Erro ao atualizar plan_limits: ${error.message}`);
    } else {
      console.log('   ✅ Plan_limits atualizado');
    }
  } catch (error) {
    console.log(`   ⚠️  Erro ao atualizar plan_limits: ${error.message}`);
  }
}

// Função para verificar dados existentes de assinatura
async function checkExistingSubscriptionData() {
  console.log('\n🔍 Verificando dados existentes de assinatura...');
  
  try {
    const { data: planLimits, error } = await supabase
      .from('plan_limits')
      .select('*')
      .limit(10);
    
    if (!error && planLimits && planLimits.length > 0) {
      console.log(`✅ Encontrados ${planLimits.length} registros em plan_limits`);
      console.log('💡 Estes dados podem ser usados como base para o sistema de assinaturas');
      
      // Mostrar alguns exemplos
      planLimits.slice(0, 3).forEach((limit, i) => {
        console.log(`\n   ${i + 1}. User: ${limit.user_id}`);
        console.log(`      Plan: ${limit.plan_id}`);
        console.log(`      Period End: ${limit.current_period_end}`);
        console.log(`      Created: ${limit.created_at}`);
      });
      
      console.log('\n🎯 RECOMENDAÇÃO:');
      console.log('   Use os dados de plan_limits como base');
      console.log('   Configure webhooks do Stripe para capturar novos pagamentos');
      console.log('   A aplicação funcionará com os dados existentes');
    } else {
      console.log('⚠️  Nenhum dado de assinatura encontrado');
      console.log('💡 Será necessário configurar dados iniciais ou aguardar novos pagamentos');
    }
  } catch (error) {
    console.log(`❌ Erro ao verificar dados existentes: ${error.message}`);
  }
}

// Executar a função
migrateStripeWebhookData();