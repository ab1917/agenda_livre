// Script para verificar e diagnosticar problemas de webhook
const { createClient } = require('@supabase/supabase-js');
const Stripe = require('stripe');
require('dotenv').config();

// Configurações
const SUPABASE_URL = 'https://oujlbmfqsgwsxddgualz.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
const stripe = new Stripe(STRIPE_SECRET_KEY);

async function checkWebhookConfig() {
  try {
    console.log('🔍 Verificando configuração de webhooks...');
    console.log('=' .repeat(60));
    
    // 1. Verificar webhooks configurados no Stripe
    console.log('\n1. 📡 Webhooks configurados no Stripe:');
    
    try {
      const webhookEndpoints = await stripe.webhookEndpoints.list();
      
      if (webhookEndpoints.data.length === 0) {
        console.log('⚠️ Nenhum webhook configurado no Stripe!');
      } else {
        console.log(`✅ Encontrados ${webhookEndpoints.data.length} webhooks:`);
        
        webhookEndpoints.data.forEach((webhook, index) => {
          console.log(`\n  ${index + 1}. Webhook ID: ${webhook.id}`);
          console.log(`     URL: ${webhook.url}`);
          console.log(`     Status: ${webhook.status}`);
          console.log(`     Eventos habilitados: ${webhook.enabled_events.length}`);
          console.log(`     Eventos: ${webhook.enabled_events.join(', ')}`);
          console.log(`     Criado em: ${new Date(webhook.created * 1000).toISOString()}`);
        });
      }
    } catch (error) {
      console.error('❌ Erro ao buscar webhooks do Stripe:', error.message);
    }
    
    // 2. Verificar se existe tabela de eventos de webhook
    console.log('\n2. 🗄️ Verificando tabela de eventos de webhook...');
    
    try {
      // Tentar diferentes nomes de tabela
      const tableNames = ['webhook_events', 'stripe.webhook_events', 'stripe_webhook_events'];
      let tableFound = false;
      
      for (const tableName of tableNames) {
        try {
          const { data, error } = await supabase
            .from(tableName)
            .select('count')
            .limit(1);
          
          if (!error) {
            console.log(`✅ Tabela encontrada: ${tableName}`);
            tableFound = true;
            
            // Buscar eventos recentes
            const { data: recentEvents, error: eventsError } = await supabase
              .from(tableName)
              .select('*')
              .order('created_at', { ascending: false })
              .limit(5);
            
            if (!eventsError && recentEvents) {
              console.log(`   Eventos recentes: ${recentEvents.length}`);
              recentEvents.forEach((event, index) => {
                console.log(`     ${index + 1}. ${event.type} - ${event.created_at}`);
              });
            }
            break;
          }
        } catch (e) {
          // Continuar tentando
        }
      }
      
      if (!tableFound) {
        console.log('⚠️ Nenhuma tabela de eventos de webhook encontrada!');
        console.log('   Isso pode explicar por que os webhooks não estão sendo processados.');
      }
    } catch (error) {
      console.error('❌ Erro ao verificar tabelas:', error.message);
    }
    
    // 3. Verificar funções de processamento de webhook
    console.log('\n3. ⚙️ Verificando funções de processamento...');
    
    try {
      // Verificar se existem schemas relacionados a stripe
      const { data: schemas, error: schemasError } = await supabase
        .from('information_schema.schemata')
        .select('schema_name')
        .eq('schema_name', 'stripe');
      
      if (!schemasError && schemas && schemas.length > 0) {
        console.log('✅ Schema stripe encontrado');
      } else {
        console.log('⚠️ Schema stripe não encontrado');
      }
    } catch (error) {
      console.log('⚠️ Não foi possível verificar schemas:', error.message);
    }
    
    // 4. Verificar eventos recentes do Stripe relacionados ao usuário
    console.log('\n4. 📊 Eventos recentes do Stripe para o customer:');
    
    try {
      // Buscar customer ID do usuário
      const { data: userData } = await supabase.auth.admin.getUserById('612985af-b040-4c72-8d78-ccbe038973b1');
      const customerId = userData?.user?.raw_user_meta_data?.stripe_customer_id;
      
      if (customerId) {
        console.log(`   Customer ID: ${customerId}`);
        
        const events = await stripe.events.list({
          limit: 10,
          types: ['checkout.session.completed', 'customer.subscription.updated', 'invoice.payment_succeeded']
        });
        
        const userEvents = events.data.filter(event => {
          const obj = event.data.object;
          return obj.customer === customerId || 
                 (obj.client_reference_id && obj.client_reference_id === '612985af-b040-4c72-8d78-ccbe038973b1');
        });
        
        console.log(`✅ Encontrados ${userEvents.length} eventos relacionados ao usuário:`);
        userEvents.forEach((event, index) => {
          console.log(`   ${index + 1}. ${event.type} - ${new Date(event.created * 1000).toISOString()}`);
          console.log(`      ID: ${event.id}`);
        });
      } else {
        console.log('⚠️ Customer ID não encontrado no metadata do usuário');
      }
    } catch (error) {
      console.error('❌ Erro ao buscar eventos do Stripe:', error.message);
    }
    
    // 5. Recomendações
    console.log('\n5. 💡 Recomendações:');
    console.log('   1. Verificar se o webhook está configurado corretamente no Stripe');
    console.log('   2. Verificar se a URL do webhook está acessível');
    console.log('   3. Verificar se as funções de processamento estão ativas');
    console.log('   4. Verificar logs do servidor para erros de webhook');
    console.log('   5. Testar webhook manualmente com eventos de teste');
    
    console.log('\n' + '=' .repeat(60));
    console.log('🔍 Verificação concluída!');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

// Executar verificação
checkWebhookConfig();

module.exports = { checkWebhookConfig };