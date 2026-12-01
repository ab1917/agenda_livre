#!/usr/bin/env node

const crypto = require('crypto');
const { execSync } = require('child_process');

// Configurações
const WEBHOOK_URL = 'https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/stripe-webhook-fixed';
const WEBHOOK_SECRET = 'whsec_zKqlVjl87jhX0JmqRCxiSn3Sf4tuUroV';

// Payload de exemplo de um evento payment_intent.succeeded
const webhookPayload = {
  id: 'evt_test_webhook',
  object: 'event',
  api_version: '2020-08-27',
  created: Math.floor(Date.now() / 1000),
  data: {
    object: {
      id: 'pi_test_payment_intent',
      object: 'payment_intent',
      amount: 2000,
      currency: 'brl',
      status: 'succeeded',
      metadata: {
        user_id: 'test_user_123',
        plan_type: 'pro'
      },
      customer: 'cus_test_customer'
    }
  },
  livemode: false,
  pending_webhooks: 1,
  request: {
    id: 'req_test_request',
    idempotency_key: null
  },
  type: 'payment_intent.succeeded'
};

function createStripeSignature(payload, secret) {
  const timestamp = Math.floor(Date.now() / 1000);
  const payloadString = JSON.stringify(payload);
  const signedPayload = `${timestamp}.${payloadString}`;
  
  const signature = crypto
    .createHmac('sha256', secret)
    .update(signedPayload, 'utf8')
    .digest('hex');
  
  return {
    timestamp,
    signature: `t=${timestamp},v1=${signature}`,
    payload: payloadString
  };
}

function testWebhook() {
  console.log('🎯 Testando Webhook Stripe - payment_intent.succeeded');
  console.log('============================================================');
  
  try {
    // Criar assinatura do Stripe
    const { signature, payload } = createStripeSignature(webhookPayload, WEBHOOK_SECRET);
    
    console.log('📝 Payload do evento:');
    console.log(JSON.stringify(webhookPayload, null, 2));
    console.log('');
    
    console.log('🔐 Assinatura gerada:', signature);
    console.log('');
    
    // Fazer requisição para o webhook
    console.log('🚀 Enviando evento para o webhook...');
    
    const curlCommand = [
      'curl',
      '-X', 'POST',
      '-H', 'Content-Type: application/json',
      '-H', `Stripe-Signature: ${signature}`,
      '-H', 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18',
      '--data-raw', payload,
      WEBHOOK_URL
    ];
    
    console.log('📡 Comando curl:', curlCommand.join(' '));
    console.log('');
    
    const response = execSync(curlCommand.join(' '), { 
      encoding: 'utf8',
      timeout: 30000
    });
    
    console.log('✅ Resposta do webhook:');
    console.log(response);
    console.log('');
    
    // Verificar se houve sucesso
    if (response.includes('success') || response.includes('received') || response.length === 0) {
      console.log('🎉 Webhook processado com sucesso!');
    } else {
      console.log('⚠️  Resposta inesperada do webhook');
    }
    
  } catch (error) {
    console.error('❌ Erro ao testar webhook:', error.message);
    
    if (error.stdout) {
      console.log('📤 Stdout:', error.stdout);
    }
    if (error.stderr) {
      console.log('📥 Stderr:', error.stderr);
    }
  }
  
  console.log('');
  console.log('📊 Próximos passos:');
  console.log('1. Verificar logs da Edge Function no Supabase Dashboard');
  console.log('2. Consultar tabela webhook_events no banco de dados');
  console.log('3. Verificar se o usuário foi atualizado corretamente');
}

// Executar teste
testWebhook();