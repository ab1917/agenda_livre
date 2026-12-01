const crypto = require('crypto');
const https = require('https');

// Configurações
const WEBHOOK_URL = 'https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/stripe-webhook-fixed';
const WEBHOOK_SECRET = 'whsec_test123'; // Secret de teste

// Payload de teste do Stripe
const testPayload = {
  id: 'evt_test_webhook',
  object: 'event',
  api_version: '2023-10-16',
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
};

// Função para gerar assinatura do Stripe
function generateStripeSignature(payload, secret) {
  const timestamp = Math.floor(Date.now() / 1000);
  const payloadString = JSON.stringify(payload);
  const signedPayload = `${timestamp}.${payloadString}`;
  
  const signature = crypto
    .createHmac('sha256', secret)
    .update(signedPayload, 'utf8')
    .digest('hex');
  
  return {
    signature: `t=${timestamp},v1=${signature}`,
    payload: payloadString
  };
}

// Função para testar o webhook
async function testWebhook() {
  console.log('🚀 Testando webhook corrigido...');
  console.log('📍 URL:', WEBHOOK_URL);
  
  const { signature, payload } = generateStripeSignature(testPayload, WEBHOOK_SECRET);
  
  console.log('📝 Payload:', payload.substring(0, 100) + '...');
  console.log('🔐 Signature:', signature);
  
  const url = new URL(WEBHOOK_URL);
  
  const options = {
    hostname: url.hostname,
    port: url.port || 443,
    path: url.pathname,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Stripe-Signature': signature,
      'Content-Length': Buffer.byteLength(payload)
    }
  };
  
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        console.log('\n📊 Status Code:', res.statusCode);
        console.log('📋 Headers:', res.headers);
        console.log('\n📄 Response Body:');
        console.log(data);
        
        if (res.statusCode === 200) {
          console.log('\n✅ Webhook funcionando corretamente!');
          if (data.includes('SubtleCryptoProvider')) {
            console.log('⚠️  Ainda há referência ao SubtleCryptoProvider');
          } else {
            console.log('🎉 Erro do SubtleCryptoProvider foi corrigido!');
          }
        } else {
          console.log('\n❌ Webhook retornou erro', res.statusCode);
          if (data.includes('SubtleCryptoProvider')) {
            console.log('🔧 Erro relacionado ao SubtleCryptoProvider detectado');
          }
        }
        
        resolve({ statusCode: res.statusCode, body: data });
      });
    });
    
    req.on('error', (error) => {
      console.error('❌ Erro na requisição:', error);
      reject(error);
    });
    
    req.write(payload);
    req.end();
  });
}

// Executar teste
testWebhook().catch(console.error);