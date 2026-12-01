const crypto = require('crypto');
const https = require('https');

// Configurações
const WEBHOOK_URL = 'https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/stripe-webhook-v2';
const WEBHOOK_SECRET = 'whsec_test_51R9vZgLPOE0QCJajE4h28jTLbMdbDABBlrqkVFPj9IQLjwaX9wdlnRSXGAc2guZPuwixuA6zpPgfTkNXD7yP4hDS00BcXmsivl';

// Função para gerar assinatura do Stripe
function generateStripeSignature(payload, secret) {
  const timestamp = Math.floor(Date.now() / 1000);
  const signedPayload = `${timestamp}.${payload}`;
  const signature = crypto.createHmac('sha256', secret).update(signedPayload).digest('hex');
  return `t=${timestamp},v1=${signature}`;
}

// Função para testar o webhook
async function testWebhook() {
  const testPayload = JSON.stringify({
    id: 'evt_test_webhook',
    object: 'event',
    api_version: '2024-06-20',
    created: Math.floor(Date.now() / 1000),
    data: {
      object: {
        id: 'cs_test_123',
        object: 'checkout.session',
        customer: 'cus_test_123',
        subscription: 'sub_test_123',
        client_reference_id: 'user_test_123'
      }
    },
    livemode: false,
    pending_webhooks: 1,
    request: {
      id: 'req_test_123',
      idempotency_key: null
    },
    type: 'checkout.session.completed'
  });

  const signature = generateStripeSignature(testPayload, WEBHOOK_SECRET);

  console.log('🚀 Testando webhook v2...');
  console.log('📄 Payload:', testPayload);
  console.log('🔐 Signature:', signature);
  console.log('');

  try {
    const response = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'stripe-signature': signature
      },
      body: testPayload
    });

    console.log('📊 Status:', response.status);
    console.log('📋 Headers:', Object.fromEntries(response.headers.entries()));
    console.log('');

    const responseBody = await response.text();
    console.log('📄 Response Body:');
    console.log(responseBody);
    console.log('');

    if (response.status === 200) {
      console.log('✅ Webhook v2 funcionando corretamente!');
      if (responseBody.includes('SubtleCryptoProvider')) {
        console.log('⚠️  Ainda há referência ao SubtleCryptoProvider');
      } else {
        console.log('🎉 Erro do SubtleCryptoProvider foi corrigido!');
      }
    } else {
      console.log(`❌ Webhook v2 retornou erro ${response.status}`);
      if (responseBody.includes('SubtleCryptoProvider')) {
        console.log('🔧 Erro relacionado ao SubtleCryptoProvider detectado');
      }
    }
  } catch (error) {
    console.error('❌ Erro ao testar webhook v2:', error.message);
  }
}

// Executar teste
testWebhook();