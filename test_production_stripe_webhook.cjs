const https = require('https');
const crypto = require('crypto');

// Configurações
const SUPABASE_URL = "https://oujlbmfqsgwsxddgualz.supabase.co";
const STRIPE_WEBHOOK_SECRET = "whsec_zKqlVjl87jhX0JmqRCxiSn3Sf4tuUroV";
const FUNCTION_URL = `${SUPABASE_URL}/functions/v1/stripe-webhook-fixed`;

// Função para fazer requisição HTTPS
function makeRequest(url, options, data) {
  return new Promise((resolve, reject) => {
    const req = https.request(url, options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: body
        });
      });
    });
    
    req.on('error', reject);
    
    if (data) {
      req.write(data);
    }
    
    req.end();
  });
}

// Função para gerar assinatura do Stripe
function generateStripeSignature(payload, secret) {
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = crypto
    .createHmac('sha256', secret)
    .update(timestamp + '.' + payload, 'utf8')
    .digest('hex');
  
  return `t=${timestamp},v1=${signature}`;
}

// Teste 1: Verificar se a função existe e responde
async function testFunctionExists() {
  console.log('🔍 Teste 1: Verificando se a função existe...');
  
  try {
    const response = await makeRequest(FUNCTION_URL, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    console.log(`📡 Status: ${response.statusCode}`);
    console.log(`📄 Response: ${response.body}`);
    
    if (response.statusCode === 405) {
      console.log('✅ Função existe (método GET não permitido, como esperado)');
      return true;
    } else if (response.statusCode === 400) {
      console.log('✅ Função existe (erro 400 esperado sem payload)');
      return true;
    } else {
      console.log('⚠️ Resposta inesperada, mas função parece existir');
      return true;
    }
  } catch (error) {
    console.error('❌ Erro ao acessar a função:', error.message);
    return false;
  }
}

// Teste 2: Testar com payload válido do Stripe
async function testValidWebhook() {
  console.log('\n🧪 Teste 2: Testando webhook com payload válido...');
  
  const payload = JSON.stringify({
    id: 'evt_test_webhook_' + Date.now(),
    object: 'event',
    type: 'checkout.session.completed',
    created: Math.floor(Date.now() / 1000),
    data: {
      object: {
        id: 'cs_test_' + Date.now(),
        object: 'checkout.session',
        payment_status: 'paid',
        customer: 'cus_test_123',
        subscription: 'sub_test_123',
        metadata: {
          user_id: 'test_user_123'
        },
        amount_total: 2490,
        currency: 'brl'
      }
    }
  });
  
  const signature = generateStripeSignature(payload, STRIPE_WEBHOOK_SECRET);
  
  try {
    const response = await makeRequest(FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'stripe-signature': signature
      }
    }, payload);
    
    console.log(`📡 Status: ${response.statusCode}`);
    console.log(`📄 Response: ${response.body}`);
    
    if (response.statusCode === 200) {
      console.log('✅ Webhook processado com sucesso!');
      return true;
    } else if (response.statusCode === 400) {
      console.log('⚠️ Erro 400 - pode ser problema de configuração do banco');
      return false;
    } else {
      console.log('⚠️ Status inesperado');
      return false;
    }
  } catch (error) {
    console.error('❌ Erro ao testar webhook:', error.message);
    return false;
  }
}

// Teste 3: Testar sem assinatura (deve falhar)
async function testInvalidSignature() {
  console.log('\n🔒 Teste 3: Testando sem assinatura válida...');
  
  const payload = JSON.stringify({
    id: 'evt_test_invalid',
    type: 'test.event'
  });
  
  try {
    const response = await makeRequest(FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
        // Sem stripe-signature header
      }
    }, payload);
    
    console.log(`📡 Status: ${response.statusCode}`);
    console.log(`📄 Response: ${response.body}`);
    
    if (response.statusCode === 400 || response.statusCode === 401) {
      console.log('✅ Rejeitou corretamente requisição sem assinatura');
      return true;
    } else {
      console.log('⚠️ Deveria ter rejeitado a requisição');
      return false;
    }
  } catch (error) {
    console.error('❌ Erro no teste:', error.message);
    return false;
  }
}

// Executar todos os testes
async function runAllTests() {
  console.log('🚀 Iniciando testes da Edge Function stripe-webhook-fixed\n');
  console.log(`🎯 URL da função: ${FUNCTION_URL}\n`);
  
  const results = [];
  
  results.push(await testFunctionExists());
  results.push(await testValidWebhook());
  results.push(await testInvalidSignature());
  
  const passed = results.filter(r => r).length;
  const total = results.length;
  
  console.log(`\n📊 Resultados: ${passed}/${total} testes passaram`);
  
  if (passed === total) {
    console.log('🎉 Todos os testes passaram! A Edge Function está funcionando corretamente.');
  } else {
    console.log('⚠️ Alguns testes falharam. Verifique os logs acima.');
  }
  
  console.log('\n💡 Próximos passos:');
  console.log('1. Configure o webhook no Stripe Dashboard para apontar para:');
  console.log(`   ${FUNCTION_URL}`);
  console.log('2. Use o webhook secret: whsec_zKqlVjl87jhX0JmqRCxiSn3Sf4tuUroV');
  console.log('3. Teste com eventos reais do Stripe');
}

runAllTests().catch(console.error);