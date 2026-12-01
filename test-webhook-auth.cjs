// Teste do webhook N8N com autenticação correta
const https = require('https');
const http = require('http');

// Configurações do N8N
const N8N_CONFIG = {
  BASE_URL: 'https://n8n.ab7digital.com.br',
  WEBHOOK_PATH: '/webhook/evolution-api-multi',
  USERNAME: 'abmessias.ti@gmail.com',
  PASSWORD: 'L@ranjeiras777'
};

// Função para fazer requisição HTTP com autenticação básica
function makeAuthenticatedRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const isHttps = urlObj.protocol === 'https:';
    const client = isHttps ? https : http;
    
    // Criar credenciais de autenticação básica
    const auth = Buffer.from(`${N8N_CONFIG.USERNAME}:${N8N_CONFIG.PASSWORD}`).toString('base64');
    
    const requestOptions = {
      hostname: urlObj.hostname,
      port: urlObj.port || (isHttps ? 443 : 80),
      path: urlObj.pathname + urlObj.search,
      method: options.method || 'GET',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/json',
        'User-Agent': 'N8N-Webhook-Test/1.0',
        ...options.headers
      },
      rejectUnauthorized: false // Para desenvolvimento
    };
    
    if (options.body) {
      const bodyData = JSON.stringify(options.body);
      requestOptions.headers['Content-Length'] = Buffer.byteLength(bodyData);
    }
    
    const req = client.request(requestOptions, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve({ status: res.statusCode, data: jsonData, headers: res.headers });
        } catch (e) {
          resolve({ status: res.statusCode, data: data, headers: res.headers });
        }
      });
    });
    
    req.on('error', (error) => {
      reject(error);
    });
    
    if (options.body) {
      req.write(JSON.stringify(options.body));
    }
    
    req.end();
  });
}

async function testWebhookWithAuth() {
  console.log('🔐 === TESTE DO WEBHOOK N8N COM AUTENTICAÇÃO ===');
  console.log('📋 Configurações:');
  console.log(`- URL Base: ${N8N_CONFIG.BASE_URL}`);
  console.log(`- Webhook: ${N8N_CONFIG.WEBHOOK_PATH}`);
  console.log(`- Usuário: ${N8N_CONFIG.USERNAME}`);
  console.log('');
  
  const testInstanceName = `test_instance_${Date.now()}`;
  
  try {
    // Teste 1: Verificar se o N8N está acessível
    console.log('🔍 === TESTE 1: ACESSO AO N8N ===');
    const healthCheck = await makeAuthenticatedRequest(`${N8N_CONFIG.BASE_URL}/healthz`);
    console.log(`📊 Status: ${healthCheck.status}`);
    if (healthCheck.status === 200) {
      console.log('✅ N8N está acessível');
    } else {
      console.log('❌ N8N não está acessível');
      console.log('📄 Resposta:', healthCheck.data);
    }
    console.log('');
    
    // Teste 2: Webhook POST com autenticação
    console.log('🔍 === TESTE 2: WEBHOOK POST COM AUTENTICAÇÃO ===');
    const webhookUrl = `${N8N_CONFIG.BASE_URL}${N8N_CONFIG.WEBHOOK_PATH}`;
    const webhookPayload = {
      instanceName: testInstanceName,
      event: 'CONNECTION_UPDATE',
      data: {
        state: 'open',
        timestamp: new Date().toISOString()
      }
    };
    
    const webhookResponse = await makeAuthenticatedRequest(webhookUrl, {
      method: 'POST',
      body: webhookPayload
    });
    
    console.log(`📊 Status: ${webhookResponse.status}`);
    console.log('📄 Resposta:', webhookResponse.data);
    
    if (webhookResponse.status === 200) {
      console.log('✅ Webhook POST funcionou');
    } else {
      console.log('❌ Webhook POST falhou');
    }
    console.log('');
    
    // Teste 3: Webhook com path específico
    console.log('🔍 === TESTE 3: WEBHOOK COM PATH ESPECÍFICO ===');
    const specificWebhookUrl = `${N8N_CONFIG.BASE_URL}${N8N_CONFIG.WEBHOOK_PATH}/evolution-api/connection-status/${testInstanceName}`;
    
    const specificResponse = await makeAuthenticatedRequest(specificWebhookUrl, {
      method: 'POST',
      body: {
        event: 'QRCODE_UPDATED',
        instanceName: testInstanceName,
        qrcode: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg=='
      }
    });
    
    console.log(`📊 Status: ${specificResponse.status}`);
    console.log('📄 Resposta:', specificResponse.data);
    
    if (specificResponse.status === 200) {
      console.log('✅ Webhook específico funcionou');
    } else {
      console.log('❌ Webhook específico falhou');
    }
    console.log('');
    
  } catch (error) {
    console.log('💥 Erro durante o teste:', error.message);
  }
  
  console.log('📊 === TESTE CONCLUÍDO ===');
}

// Executar teste
testWebhookWithAuth().catch(console.error);