// Teste do webhook N8N com autenticação correta
const https = require('https');
const http = require('http');

// Configurações corretas baseadas no workflow
const CONFIG = {
  N8N_BASE_URL: 'https://n8n.ab7digital.com.br',
  WEBHOOK_PATH: '/webhook/evolution-api-multi/evolution-api/connection-status',
  EVOLUTION_API_URL: 'https://evo.ab7digital.com.br',
  EVOLUTION_API_KEY: 'ODRlMTk3Y2YtY2VmMS00NzczLWFkYTAtODljM2ZmMDIxZTRj',
  TEST_INSTANCE: `test_instance_${Date.now()}`,
  // Credenciais de autenticação do webhook (podem precisar ser configuradas)
  WEBHOOK_AUTH_HEADER: 'x-n8n-auth',
  WEBHOOK_AUTH_VALUE: 'webhook-auth-token' // Este valor pode precisar ser ajustado
};

console.log('🚀 === TESTE DO WEBHOOK N8N COM AUTENTICAÇÃO ===');
console.log('📋 Configurações:');
console.log(`- N8N Base URL: ${CONFIG.N8N_BASE_URL}`);
console.log(`- Webhook Path: ${CONFIG.WEBHOOK_PATH}`);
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
    const result = await makeRequest(CONFIG.N8N_BASE_URL);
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

// Teste 2: Testar webhook sem autenticação
async function testWebhookNoAuth() {
  console.log('🔍 === TESTE 2: WEBHOOK SEM AUTENTICAÇÃO ===');
  const webhookUrl = `${CONFIG.N8N_BASE_URL}${CONFIG.WEBHOOK_PATH}/${CONFIG.TEST_INSTANCE}`;
  
  try {
    const result = await makeRequest(webhookUrl, {
      method: 'POST',
      body: {
        event: 'connection.update',
        instanceName: CONFIG.TEST_INSTANCE,
        data: {
          state: 'open',
          status: 'connected'
        },
        timestamp: new Date().toISOString()
      }
    });
    
    console.log(`📊 Status: ${result.status}`);
    console.log(`📄 Resposta:`, result.data);
    
    if (result.status === 200) {
      console.log('✅ Webhook funcionando sem autenticação');
      return true;
    } else {
      console.log('❌ Webhook falhou sem autenticação');
      return false;
    }
  } catch (error) {
    console.log('❌ Erro no webhook sem autenticação:', error.message);
    return false;
  }
}

// Teste 3: Testar webhook com diferentes tipos de autenticação
async function testWebhookWithAuth() {
  console.log('🔍 === TESTE 3: WEBHOOK COM AUTENTICAÇÃO ===');
  const webhookUrl = `${CONFIG.N8N_BASE_URL}${CONFIG.WEBHOOK_PATH}/${CONFIG.TEST_INSTANCE}`;
  
  const authMethods = [
    {
      name: 'Header Auth',
      headers: {
        [CONFIG.WEBHOOK_AUTH_HEADER]: CONFIG.WEBHOOK_AUTH_VALUE
      }
    },
    {
      name: 'Authorization Bearer',
      headers: {
        'Authorization': `Bearer ${CONFIG.WEBHOOK_AUTH_VALUE}`
      }
    },
    {
      name: 'X-API-Key',
      headers: {
        'X-API-Key': CONFIG.WEBHOOK_AUTH_VALUE
      }
    },
    {
      name: 'Evolution API Key',
      headers: {
        'apikey': CONFIG.EVOLUTION_API_KEY
      }
    }
  ];
  
  for (const authMethod of authMethods) {
    console.log(`\n🔐 Testando: ${authMethod.name}`);
    
    try {
      const result = await makeRequest(webhookUrl, {
        method: 'POST',
        headers: authMethod.headers,
        body: {
          event: 'connection.update',
          instanceName: CONFIG.TEST_INSTANCE,
          data: {
            state: 'open',
            status: 'connected'
          },
          timestamp: new Date().toISOString()
        }
      });
      
      console.log(`📊 Status: ${result.status}`);
      console.log(`📄 Resposta:`, result.data);
      
      if (result.status === 200) {
        console.log(`✅ Webhook funcionando com ${authMethod.name}`);
        return { success: true, method: authMethod.name };
      } else {
        console.log(`❌ Webhook falhou com ${authMethod.name}`);
      }
    } catch (error) {
      console.log(`❌ Erro com ${authMethod.name}:`, error.message);
    }
  }
  
  return { success: false };
}

// Teste 4: Testar webhook base (sem parâmetros)
async function testWebhookBase() {
  console.log('🔍 === TESTE 4: WEBHOOK BASE ===');
  const webhookUrl = `${CONFIG.N8N_BASE_URL}/webhook/evolution-api-multi`;
  
  try {
    const result = await makeRequest(webhookUrl, {
      method: 'POST',
      body: {
        event: 'test',
        instanceName: CONFIG.TEST_INSTANCE,
        timestamp: new Date().toISOString()
      }
    });
    
    console.log(`📊 Status: ${result.status}`);
    console.log(`📄 Resposta:`, result.data);
    
    if (result.status === 200) {
      console.log('✅ Webhook base funcionando');
      return true;
    } else {
      console.log('❌ Webhook base falhou');
      return false;
    }
  } catch (error) {
    console.log('❌ Erro no webhook base:', error.message);
    return false;
  }
}

// Teste 5: Testar diferentes paths do webhook
async function testWebhookPaths() {
  console.log('🔍 === TESTE 5: DIFERENTES PATHS DO WEBHOOK ===');
  
  const paths = [
    '/webhook/evolution-api-multi',
    `/webhook/evolution-api-multi/${CONFIG.TEST_INSTANCE}`,
    `/webhook/evolution-api-multi/evolution-api/connection-status/${CONFIG.TEST_INSTANCE}`,
    `/webhook/evolution-api/connection-status/${CONFIG.TEST_INSTANCE}`
  ];
  
  for (const path of paths) {
    console.log(`\n🛤️ Testando path: ${path}`);
    const webhookUrl = `${CONFIG.N8N_BASE_URL}${path}`;
    
    try {
      const result = await makeRequest(webhookUrl, {
        method: 'POST',
        body: {
          event: 'test',
          instanceName: CONFIG.TEST_INSTANCE,
          timestamp: new Date().toISOString()
        }
      });
      
      console.log(`📊 Status: ${result.status}`);
      console.log(`📄 Resposta:`, typeof result.data === 'string' ? result.data.substring(0, 100) + '...' : result.data);
      
      if (result.status === 200) {
        console.log(`✅ Path funcionando: ${path}`);
        return { success: true, path: path };
      }
    } catch (error) {
      console.log(`❌ Erro no path ${path}:`, error.message);
    }
  }
  
  return { success: false };
}

// Executar todos os testes
async function runAllTests() {
  const tests = [
    { name: 'Acesso ao N8N', func: testN8NAccess },
    { name: 'Webhook sem Auth', func: testWebhookNoAuth },
    { name: 'Webhook com Auth', func: testWebhookWithAuth },
    { name: 'Webhook Base', func: testWebhookBase },
    { name: 'Paths do Webhook', func: testWebhookPaths }
  ];
  
  let passedTests = 0;
  const results = [];
  
  for (const test of tests) {
    console.log('');
    const result = await test.func();
    const passed = result === true || (result && result.success);
    results.push({ name: test.name, passed: passed, details: result });
    if (passed) passedTests++;
  }
  
  console.log('');
  console.log('📊 === RELATÓRIO FINAL ===');
  results.forEach(result => {
    console.log(`${result.passed ? '✅' : '❌'} ${result.name}: ${result.passed ? 'PASSOU' : 'FALHOU'}`);
    if (result.details && typeof result.details === 'object' && result.details.method) {
      console.log(`   └─ Método: ${result.details.method}`);
    }
    if (result.details && typeof result.details === 'object' && result.details.path) {
      console.log(`   └─ Path: ${result.details.path}`);
    }
  });
  
  console.log('');
  console.log(`🎯 Resultado: ${passedTests}/${tests.length} testes passaram`);
  
  if (passedTests > 0) {
    console.log('🎉 Pelo menos um teste passou! O webhook N8N tem conectividade.');
  } else {
    console.log('⚠️ Todos os testes falharam. Verifique se o workflow está ativo e as configurações.');
  }
  
  console.log('');
  console.log('💡 === PRÓXIMOS PASSOS ===');
  console.log('1. Verifique se o workflow está ATIVO no N8N');
  console.log('2. Confirme as credenciais de autenticação no N8N');
  console.log('3. Teste manualmente no N8N usando o botão "Test workflow"');
  console.log('4. Verifique os logs de execução no N8N');
  
  return passedTests > 0;
}

// Executar os testes
runAllTests().catch(console.error);