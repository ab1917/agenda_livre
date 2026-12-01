// Teste do webhook N8N com payload correto da Evolution API
const https = require('https');
const http = require('http');

// Configurações
const CONFIG = {
  N8N_BASE_URL: 'https://n8n.ab7digital.com.br',
  WEBHOOK_PATH: '/webhook/evolution-api-multi/evolution-api/connection-status',
  TEST_INSTANCE: `test_instance_${Date.now()}`,
  // Possíveis tokens de autenticação
  AUTH_TOKENS: [
    'webhook-auth-token',
    'evolution-api-key',
    'n8n-webhook-key',
    'ODRlMTk3Y2YtY2VmMS00NzczLWFkYTAtODljM2ZmMDIxZTRj'
  ]
};

console.log('🚀 === TESTE WEBHOOK EVOLUTION API PAYLOAD ===');
console.log(`📋 Instância de teste: ${CONFIG.TEST_INSTANCE}`);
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
      method: options.method || 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Evolution-API/1.0',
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

// Payloads de teste baseados na Evolution API
const TEST_PAYLOADS = {
  qrcode_updated: {
    event: 'qrcode.updated',
    instanceName: CONFIG.TEST_INSTANCE,
    data: {
      qrcode: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAQAAAAEA...',
      pairingCode: null
    },
    destination: CONFIG.TEST_INSTANCE,
    date_time: new Date().toISOString(),
    sender: 'evolution-api',
    server_url: 'https://evo.ab7digital.com.br',
    apikey: 'ODRlMTk3Y2YtY2VmMS00NzczLWFkYTAtODljM2ZmMDIxZTRj'
  },
  
  connection_update: {
    event: 'connection.update',
    instanceName: CONFIG.TEST_INSTANCE,
    data: {
      state: 'open',
      statusReason: 200,
      qr: null
    },
    destination: CONFIG.TEST_INSTANCE,
    date_time: new Date().toISOString(),
    sender: 'evolution-api',
    server_url: 'https://evo.ab7digital.com.br',
    apikey: 'ODRlMTk3Y2YtY2VmMS00NzczLWFkYTAtODljM2ZmMDIxZTRj'
  },
  
  messages_upsert: {
    event: 'messages.upsert',
    instanceName: CONFIG.TEST_INSTANCE,
    data: {
      key: {
        remoteJid: '5511999999999@s.whatsapp.net',
        fromMe: false,
        id: '3EB0C767D82B1E6955C4'
      },
      message: {
        conversation: 'Olá! Como posso ajudar?'
      },
      messageTimestamp: Math.floor(Date.now() / 1000),
      status: 'RECEIVED'
    },
    destination: CONFIG.TEST_INSTANCE,
    date_time: new Date().toISOString(),
    sender: 'evolution-api',
    server_url: 'https://evo.ab7digital.com.br',
    apikey: 'ODRlMTk3Y2YtY2VmMS00NzczLWFkYTAtODljM2ZmMDIxZTRj'
  },
  
  instance_status: {
    event: 'status.instance',
    instanceName: CONFIG.TEST_INSTANCE,
    data: {
      instance: {
        instanceName: CONFIG.TEST_INSTANCE,
        status: 'open'
      }
    },
    destination: CONFIG.TEST_INSTANCE,
    date_time: new Date().toISOString(),
    sender: 'evolution-api',
    server_url: 'https://evo.ab7digital.com.br',
    apikey: 'ODRlMTk3Y2YtY2VmMS00NzczLWFkYTAtODljM2ZmMDIxZTRj'
  }
};

// Teste com diferentes métodos de autenticação
async function testWebhookWithPayload(payloadName, payload, authHeaders = {}) {
  console.log(`\n🔍 === TESTANDO: ${payloadName.toUpperCase()} ===`);
  
  const webhookUrl = `${CONFIG.N8N_BASE_URL}${CONFIG.WEBHOOK_PATH}/${CONFIG.TEST_INSTANCE}`;
  console.log(`🔗 URL: ${webhookUrl}`);
  console.log(`📦 Payload:`, JSON.stringify(payload, null, 2));
  
  try {
    const result = await makeRequest(webhookUrl, {
      method: 'POST',
      headers: authHeaders,
      body: payload
    });
    
    console.log(`📊 Status: ${result.status}`);
    console.log(`📄 Resposta:`, result.data);
    
    if (result.status === 200) {
      console.log(`✅ Sucesso com ${payloadName}`);
      return { success: true, payload: payloadName };
    } else if (result.status === 403) {
      console.log(`🔐 Erro de autenticação com ${payloadName}`);
      return { success: false, error: 'auth', payload: payloadName };
    } else {
      console.log(`❌ Falha com ${payloadName}: ${result.status}`);
      return { success: false, error: 'other', payload: payloadName };
    }
  } catch (error) {
    console.log(`💥 Erro com ${payloadName}:`, error.message);
    return { success: false, error: 'network', payload: payloadName };
  }
}

// Teste com diferentes tokens de autenticação
async function testWithDifferentAuth() {
  console.log('🔐 === TESTANDO DIFERENTES MÉTODOS DE AUTENTICAÇÃO ===');
  
  const authMethods = [
    { name: 'Sem Auth', headers: {} },
    { name: 'X-API-Key', headers: { 'X-API-Key': CONFIG.AUTH_TOKENS[0] } },
    { name: 'Authorization Bearer', headers: { 'Authorization': `Bearer ${CONFIG.AUTH_TOKENS[1]}` } },
    { name: 'apikey Header', headers: { 'apikey': CONFIG.AUTH_TOKENS[3] } },
    { name: 'x-n8n-auth', headers: { 'x-n8n-auth': CONFIG.AUTH_TOKENS[0] } },
    { name: 'x-evolution-key', headers: { 'x-evolution-key': CONFIG.AUTH_TOKENS[3] } }
  ];
  
  const testPayload = TEST_PAYLOADS.connection_update;
  
  for (const authMethod of authMethods) {
    console.log(`\n🔑 Testando: ${authMethod.name}`);
    const result = await testWebhookWithPayload(`auth-test-${authMethod.name}`, testPayload, authMethod.headers);
    
    if (result.success) {
      console.log(`🎉 SUCESSO! Método de autenticação funcionando: ${authMethod.name}`);
      return { success: true, authMethod: authMethod.name, headers: authMethod.headers };
    }
  }
  
  return { success: false };
}

// Teste todos os payloads com autenticação bem-sucedida
async function testAllPayloads(authHeaders = {}) {
  console.log('\n📦 === TESTANDO TODOS OS PAYLOADS ===');
  
  const results = [];
  
  for (const [payloadName, payload] of Object.entries(TEST_PAYLOADS)) {
    const result = await testWebhookWithPayload(payloadName, payload, authHeaders);
    results.push(result);
  }
  
  return results;
}

// Executar todos os testes
async function runAllTests() {
  console.log('🚀 Iniciando testes do webhook Evolution API...');
  
  // Primeiro, encontrar método de autenticação que funciona
  const authResult = await testWithDifferentAuth();
  
  let finalResults = [];
  
  if (authResult.success) {
    console.log(`\n🎯 Usando autenticação: ${authResult.authMethod}`);
    finalResults = await testAllPayloads(authResult.headers);
  } else {
    console.log('\n⚠️ Nenhum método de autenticação funcionou, testando sem autenticação...');
    finalResults = await testAllPayloads();
  }
  
  // Relatório final
  console.log('\n📊 === RELATÓRIO FINAL ===');
  const successCount = finalResults.filter(r => r.success).length;
  
  finalResults.forEach(result => {
    console.log(`${result.success ? '✅' : '❌'} ${result.payload}: ${result.success ? 'SUCESSO' : `FALHA (${result.error})`}`);
  });
  
  console.log(`\n🎯 Resultado: ${successCount}/${finalResults.length} payloads funcionaram`);
  
  if (authResult.success) {
    console.log(`🔑 Método de autenticação: ${authResult.authMethod}`);
    console.log(`📋 Headers necessários:`, JSON.stringify(authResult.headers, null, 2));
  }
  
  console.log('\n💡 === PRÓXIMOS PASSOS ===');
  if (successCount > 0) {
    console.log('✅ Webhook está funcionando!');
    console.log('1. Use os payloads que funcionaram como referência');
    console.log('2. Configure a Evolution API para enviar dados neste formato');
    console.log('3. Verifique os logs do N8N para mais detalhes');
  } else {
    console.log('❌ Webhook não está funcionando');
    console.log('1. Verifique se o workflow está ATIVO no N8N');
    console.log('2. Confirme as credenciais de autenticação');
    console.log('3. Teste manualmente no N8N');
  }
  
  return successCount > 0;
}

// Executar os testes
runAllTests().catch(console.error);