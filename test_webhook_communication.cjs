const https = require('https');
const crypto = require('crypto');

// Generate a proper Stripe signature
function generateStripeSignature(payload, secret) {
  const timestamp = Math.floor(Date.now() / 1000);
  const signedPayload = `${timestamp}.${payload}`;
  const signature = crypto.createHmac('sha256', secret).update(signedPayload, 'utf8').digest('hex');
  return `t=${timestamp},v1=${signature}`;
}

function testWebhook() {
  const data = JSON.stringify({
    type: 'checkout.session.completed',
    data: {
      object: {
        id: 'cs_test_123',
        payment_status: 'paid'
      }
    }
  });

  // Use a test webhook secret (you should replace this with your actual webhook secret)
  const webhookSecret = 'test_secret_key'; // Without whsec_ prefix for HMAC
  const stripeSignature = generateStripeSignature(data, webhookSecret);

  const options = {
    hostname: 'oujlbmfqsgwsxddgualz.supabase.co',
    port: 443,
    path: '/functions/v1/stripe-webhook',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': data.length,
      'Stripe-Signature': stripeSignature
    }
  };

  const req = https.request(options, (res) => {
    console.log(`\n🔍 Status Code: ${res.statusCode}`);
    console.log(`📋 Headers:`, res.headers);
    
    let responseBody = '';
    res.on('data', (chunk) => {
      responseBody += chunk;
    });
    
    res.on('end', () => {
      console.log(`\n📄 Response Body:`);
      console.log(responseBody || '(empty)');
      
      if (res.statusCode === 200) {
        console.log('\n✅ Webhook está funcionando corretamente!');
      } else {
        console.log(`\n❌ Webhook retornou erro ${res.statusCode}`);
        if (responseBody.includes('SubtleCryptoProvider')) {
          console.log('🔧 Erro relacionado ao SubtleCryptoProvider detectado');
        }
      }
    });
  });

  req.on('error', (error) => {
    console.error('❌ Erro na requisição:', error);
  });

  req.write(data);
  req.end();
}

console.log('🧪 Testando comunicação com webhook do Supabase...');
testWebhook();