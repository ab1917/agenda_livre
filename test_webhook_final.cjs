#!/usr/bin/env node

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');
const fetch = require('node-fetch');

// Configuração do Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Variáveis de ambiente SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY não encontradas');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Configuração do webhook
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
const webhookUrl = 'https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/stripe-webhook';

if (!webhookSecret) {
  console.error('❌ STRIPE_WEBHOOK_SECRET não encontrada');
  process.exit(1);
}

async function testWebhookFunction() {
  console.log('🧪 Testando função do webhook após correções...');
  
  try {
    // 1. Verificar se as funções foram criadas corretamente
    console.log('\n1. Verificando funções no banco de dados...');
    
    const { data: functions, error: functionsError } = await supabase
      .from('information_schema.routines')
      .select('routine_name, routine_schema, routine_type')
      .like('routine_name', '%register_webhook%');
    
    if (functionsError) {
      console.error('❌ Erro ao verificar funções:', functionsError);
    } else {
      console.log('✅ Funções encontradas:', functions);
    }
    
    // 2. Testar chamada direta da função stripe.register_webhook_event
    console.log('\n2. Testando função stripe.register_webhook_event...');
    
    const testEventData = {
      id: 'evt_test_' + Date.now(),
      type: 'customer.subscription.created',
      data: {
        object: {
          id: 'sub_test_123',
          customer: 'cus_test_123',
          status: 'active'
        }
      }
    };
    
    const { data: testResult, error: testError } = await supabase.rpc(
      'stripe.register_webhook_event',
      {
        event_data: testEventData,
        event_id: testEventData.id,
        event_type: testEventData.type
      }
    );
    
    if (testError) {
      console.error('❌ Erro ao testar função:', testError);
    } else {
      console.log('✅ Função testada com sucesso:', testResult);
    }
    
    // 3. Simular webhook real
    console.log('\n3. Simulando webhook real...');
    
    const payload = JSON.stringify({
      id: 'evt_test_webhook_' + Date.now(),
      object: 'event',
      type: 'customer.subscription.updated',
      data: {
        object: {
          id: 'sub_test_webhook_123',
          customer: 'cus_test_webhook_123',
          status: 'active',
          current_period_start: Math.floor(Date.now() / 1000),
          current_period_end: Math.floor(Date.now() / 1000) + 2592000
        }
      },
      created: Math.floor(Date.now() / 1000)
    });
    
    // Criar assinatura do Stripe
    const timestamp = Math.floor(Date.now() / 1000);
    const signedPayload = timestamp + '.' + payload;
    const signature = crypto
      .createHmac('sha256', webhookSecret.replace('whsec_', ''))
      .update(signedPayload, 'utf8')
      .digest('hex');
    
    const stripeSignature = `t=${timestamp},v1=${signature}`;
    
    console.log('📡 Enviando webhook para:', webhookUrl);
    console.log('🔐 Assinatura:', stripeSignature.substring(0, 50) + '...');
    
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Stripe-Signature': stripeSignature
      },
      body: payload
    });
    
    const responseText = await response.text();
    
    console.log('📊 Status da resposta:', response.status);
    console.log('📄 Resposta:', responseText);
    
    if (response.ok) {
      console.log('✅ Webhook processado com sucesso!');
    } else {
      console.log('❌ Webhook falhou:', response.status, responseText);
    }
    
    // 4. Verificar eventos registrados
    console.log('\n4. Verificando eventos registrados...');
    
    const { data: events, error: eventsError } = await supabase
      .from('webhook_events')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5);
    
    if (eventsError) {
      console.error('❌ Erro ao buscar eventos:', eventsError);
    } else {
      console.log('📋 Últimos eventos registrados:', events?.length || 0);
      if (events && events.length > 0) {
        events.forEach((event, index) => {
          console.log(`  ${index + 1}. ${event.event_type} - ${event.event_id} (${event.created_at})`);
        });
      }
    }
    
  } catch (error) {
    console.error('❌ Erro durante o teste:', error);
  }
}

// Executar teste
console.log('🚀 Iniciando teste final do webhook do Stripe...');
console.log('=' .repeat(60));

testWebhookFunction()
  .then(() => {
    console.log('\n' + '='.repeat(60));
    console.log('✅ Teste concluído!');
    console.log('\n📋 PRÓXIMOS PASSOS:');
    console.log('1. Se o webhook ainda falhar, execute o SQL no painel do Supabase');
    console.log('2. Verifique os logs no painel do Supabase em "Edge Functions"');
    console.log('3. Teste com eventos reais do Stripe');
    console.log('4. Monitore a tabela webhook_events para novos registros');
  })
  .catch(error => {
    console.error('❌ Erro fatal:', error);
    process.exit(1);
  });