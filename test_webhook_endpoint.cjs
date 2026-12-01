const https = require('https');
const crypto = require('crypto');
require('dotenv').config();

// Configurações
const WEBHOOK_URL = 'https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/stripe-webhook';
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;

if (!STRIPE_WEBHOOK_SECRET) {
  console.error('❌ STRIPE_WEBHOOK_SECRET não encontrado nas variáveis de ambiente');
  process.exit(1);
}

// Simular um evento do Stripe
const mockEvent = {
  id: `evt_test_${Date.now()}`,
  object: 'event',
  api_version: '2020-08-27',
  created: Math.floor(Date.now() / 1000),
  data: {
    object: {
      id: `cs_test_${Date.now()}`,
      object: 'checkout.session',
      customer: `cus_test_${Date.now()}`,
      subscription: `sub_test_${Date.now()}`,
      metadata: {
        user_id: '123',
        plan_id: '456'
      },
      amount_total: 2990,
      currency: 'brl',
      payment_status: 'paid'
    }
  },
  livemode: false,
  pending_webhooks: 1,
  request: {
    id: null,
    idempotency_key: null
  },
  type: 'checkout.session.completed'
};

function createStripeSignature(payload, secret) {
  const timestamp = Math.floor(Date.now() / 1000);
  const payloadString = JSON.stringify(payload);
  const signedPayload = `${timestamp}.${payloadString}`;
  const signature = crypto.createHmac('sha256', secret).update(signedPayload, 'utf8').digest('hex');
  return `t=${timestamp},v1=${signature}`;
}

async function testWebhookEndpoint() {
  console.log('🧪 Testando endpoint do webhook do Stripe...');
  console.log('🔗 URL:', WEBHOOK_URL);
  
  const payload = JSON.stringify(mockEvent);
  const signature = createStripeSignature(mockEvent, STRIPE_WEBHOOK_SECRET);
  
  console.log('📤 Enviando evento de teste:', mockEvent.type);
  console.log('🔐 Assinatura gerada:', signature.substring(0, 50) + '...');
  
  return new Promise((resolve, reject) => {
    const url = new URL(WEBHOOK_URL);
    
    const options = {
      hostname: url.hostname,
      port: url.port || 443,
      path: url.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
        'Stripe-Signature': signature,
        'User-Agent': 'Stripe/1.0 (+https://stripe.com/docs/webhooks)'
      }
    };
    
    const req = https.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        console.log('📊 Status da resposta:', res.statusCode);
        console.log('📋 Headers da resposta:', res.headers);
        console.log('📄 Corpo da resposta:', data);
        
        if (res.statusCode === 200) {
          console.log('✅ Webhook respondeu com sucesso!');
          resolve(true);
        } else {
          console.log('❌ Webhook retornou erro:', res.statusCode);
          resolve(false);
        }
      });
    });
    
    req.on('error', (error) => {
      console.error('❌ Erro na requisição:', error);
      resolve(false);
    });
    
    req.write(payload);
    req.end();
  });
}

async function main() {
  console.log('🚀 Iniciando teste do endpoint do webhook\n');
  
  const success = await testWebhookEndpoint();
  
  if (success) {
    console.log('\n✅ Teste do endpoint concluído com SUCESSO!');
    console.log('🎉 O endpoint do webhook está funcionando corretamente');
  } else {
    console.log('\n❌ Teste do endpoint FALHOU!');
    console.log('🔧 Verifique as configurações do webhook');
  }
}

main().catch(console.error);