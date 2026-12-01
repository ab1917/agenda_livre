// Teste corrigido do webhook N8N com URL atualizada
const https = require('https');
const http = require('http');

// Configurações corretas
const CONFIG = {
  N8N_WEBHOOK_URL: 'https://n8n.ab7digital.com.br/webhook/evolution-api-multi',
  EVOLUTION_API_URL: 'https://evo.ab7digital.com.br',
  EVOLUTION_API_KEY: 'ODRlMTk3Y2YtY2VmMS00NzczLWFkYTAtODljM2ZmMDIxZTRj',
  TEST_INSTANCE: `test_instance_${Date.now()}`
};

console.log('🚀 === TESTE CORRIGIDO DO WEBHOOK N8N ===');
console.log('📋 Configurações:');
console.log(`- N8N Webhook: ${CONFIG.N8N_WEBHOOK_URL}`);
console.log(`- Evolution API: ${CONFIG.EVOLUTION_API_URL}`);
console.log(`- Instância de teste: ${CONFIG.TEST_INSTANCE}`);
console.log('');

// Função para fazer requisições HTTP
function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const isHttps = urlObj.protocol === 'https:';
    const client = isHttps ? https : http;
    
    const requestOptions = {
      hostname: urlObj.hostname,
      port: urlObj.port || (isHttps ? 443 : 80),
      path: urlObj.pathname + urlObj.search,
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'N8N-Test/1.0',
        ...options.headers
      }
    };
    
    const req = client.request(requestOptions, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve({ status: res.statusCode, data: jsonData, headers: res.headers });
        } catch (e) {
          resolve({ status: res.statusCode, data: data, headers: res.headers });
        }
      });
    });
    
    req.on('error', reject);
    
    if (options.body) {
      req.write(JSON.stringify(options.body));
    }
    
    req.end();
  });
}

// Teste 1: Verificar se N8N está acessível
async function testN8NAccess() {
  console.log('🔍 === TESTE 1: ACESSO AO N8N ===');
  try {
    const result = await makeRequest('https://n8n.ab7digital.com.br');
    console.log(`📊 Status: ${result.status}`);
    
    if (result.status === 200) {
      console.log('✅ N8N está acessível');
      return true;
    } else {
      console.log('❌ N8N não está acessível');
      return false;
    }
  } catch (error) {
    console.log('❌ Erro ao acessar N8N:', error.message);
    return false;
  }
}

// Teste 2: Testar webhook com GET
async function testWebhookGET() {
  console.log('🔍 === TESTE 2: WEBHOOK GET ===');
  const webhookUrl = `${CONFIG.N8N_WEBHOOK_URL}/evolution-api/connection-status/${CONFIG.TEST_INSTANCE}`;
  
  try {
    const result = await makeRequest(webhookUrl);
    console.log(`📊 Status: ${result.status}`);
    console.log(`📄 Resposta:`, result.data);
    
    if (result.status === 200) {
      console.log('✅ Webhook GET funcionando');
      return true;
    } else {
      console.log('❌ Webhook GET falhou');
      return false;
    }
  } catch (error) {
    console.log('❌ Erro no webhook GET:', error.message);
    return false;
  }
}

// Teste 3: Testar webhook com POST (simulando evento da Evolution API)
async function testWebhookPOST() {
  console.log('🔍 === TESTE 3: WEBHOOK POST ===');
  const webhookUrl = `${CONFIG.N8N_WEBHOOK_URL}/evolution-api/connection-status/${CONFIG.TEST_INSTANCE}`;
  
  const testPayload = {
    event: 'connection.update',
    instanceName: CONFIG.TEST_INSTANCE,
    data: {
      state: 'open',
      status: 'connected'
    },
    timestamp: new Date().toISOString()
  };
  
  try {
    const result = await makeRequest(webhookUrl, {
      method: 'POST',
      body: testPayload,
      headers: {
        'x-evolution-event': 'connection.update'
      }
    });
    
    console.log(`📊 Status: ${result.status}`);
    console.log(`📄 Resposta:`, result.data);
    
    if (result.status === 200) {
      console.log('✅ Webhook POST funcionando');
      return true;
    } else {
      console.log('❌ Webhook POST falhou');
      return false;
    }
  } catch (error) {
    console.log('❌ Erro no webhook POST:', error.message);
    return false;
  }
}

// Teste 4: Testar criação de instância via webhook
async function testCreateInstance() {
  console.log('🔍 === TESTE 4: CRIAR INSTÂNCIA VIA WEBHOOK ===');
  const webhookUrl = `${CONFIG.N8N_WEBHOOK_URL}/evolution-api/connection-status/${CONFIG.TEST_INSTANCE}`;
  
  const createPayload = {
    action: 'create_instance',
    instanceName: CONFIG.TEST_INSTANCE,
    professionalData: {
      evolution_api_url: CONFIG.EVOLUTION_API_URL,
      evolution_api_key: CONFIG.EVOLUTION_API_KEY
    },
    timestamp: new Date().toISOString()
  };
  
  try {
    const result = await makeRequest(webhookUrl, {
      method: 'POST',
      body: createPayload
    });
    
    console.log(`📊 Status: ${result.status}`);
    console.log(`📄 Resposta:`, result.data);
    
    if (result.status === 200) {
      console.log('✅ Criação de instância funcionando');
      return true;
    } else {
      console.log('❌ Criação de instância falhou');
      return false;
    }
  } catch (error) {
    console.log('❌ Erro na criação de instância:', error.message);
    return false;
  }
}

// Executar todos os testes
async function runAllTests() {
  const tests = [
    { name: 'Acesso ao N8N', func: testN8NAccess },
    { name: 'Webhook GET', func: testWebhookGET },
    { name: 'Webhook POST', func: testWebhookPOST },
    { name: 'Criar Instância', func: testCreateInstance }
  ];
  
  let passedTests = 0;
  const results = [];
  
  for (const test of tests) {
    console.log('');
    const result = await test.func();
    results.push({ name: test.name, passed: result });
    if (result) passedTests++;
  }
  
  console.log('');
  console.log('📊 === RELATÓRIO FINAL ===');
  results.forEach(result => {
    console.log(`${result.passed ? '✅' : '❌'} ${result.name}: ${result.passed ? 'PASSOU' : 'FALHOU'}`);
  });
  
  console.log('');
  console.log(`🎯 Resultado: ${passedTests}/${tests.length} testes passaram`);
  
  if (passedTests === tests.length) {
    console.log('🎉 Todos os testes passaram! O webhook N8N está funcionando corretamente.');
  } else {
    console.log('⚠️ Alguns testes falharam. Verifique os logs acima para mais detalhes.');
  }
  
  return passedTests === tests.length;
}

// Executar os testes
runAllTests().catch(console.error);