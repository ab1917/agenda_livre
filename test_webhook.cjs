#!/usr/bin/env node

const https = require('https');
const http = require('http');

// Configurações do teste
const config = {
  baseUrl: 'https://n8n.ab7digital.com.br',
  webhookId: 'evolution-api-multi',
  instanceName: 'test-instance',
  testPayload: {
    event: 'connection.update',
    data: {
      state: 'open',
      instance: 'test-instance'
    },
    timestamp: new Date().toISOString()
  }
};

// Diferentes URLs para testar
const urlsToTest = [
  `${config.baseUrl}/webhook/${config.webhookId}/evolution-api/connection-status/${config.instanceName}`,
  `${config.baseUrl}/webhook-test/${config.webhookId}/evolution-api/connection-status/${config.instanceName}`,
  `${config.baseUrl}/webhook/evolution-api/connection-status/${config.instanceName}`,
  `${config.baseUrl}/webhook-test/evolution-api/connection-status/${config.instanceName}`
];

// Diferentes tipos de autenticação para testar
const authTypes = [
  { name: 'Sem autenticação', headers: {} },
  { name: 'Basic Auth (n8n)', headers: { 'Authorization': 'Basic YWJtZXNzaWFzLnRpQGdtYWlsLmNvbTpMQHJhbmplaXJhczc3Nw==' } },
  { name: 'Bearer Token', headers: { 'Authorization': 'Bearer test-token' } },
  { name: 'API Key Header', headers: { 'X-API-Key': 'test-api-key' } },
  { name: 'Custom Header', headers: { 'X-Webhook-Auth': 'webhook-secret' } }
];

function makeRequest(url, headers) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const postData = JSON.stringify(config.testPayload);
    
    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port || (urlObj.protocol === 'https:' ? 443 : 80),
      path: urlObj.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
        ...headers
      },
      timeout: 10000
    };

    const client = urlObj.protocol === 'https:' ? https : http;
    
    const req = client.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          statusMessage: res.statusMessage,
          headers: res.headers,
          body: data
        });
      });
    });
    
    req.on('error', (err) => {
      reject(err);
    });
    
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });
    
    req.write(postData);
    req.end();
  });
}

async function testWebhook() {
  console.log('🧪 Iniciando teste do webhook n8n...');
  console.log('📦 Payload de teste:', JSON.stringify(config.testPayload, null, 2));
  console.log('\n' + '='.repeat(80));
  
  for (const url of urlsToTest) {
    console.log(`\n🔗 Testando URL: ${url}`);
    console.log('-'.repeat(80));
    
    for (const auth of authTypes) {
      try {
        console.log(`\n🔐 Testando ${auth.name}...`);
        
        const response = await makeRequest(url, auth.headers);
        
        console.log(`✅ Status: ${response.statusCode} ${response.statusMessage}`);
        
        if (response.statusCode === 200 || response.statusCode === 201) {
          console.log('🎉 SUCESSO! Webhook funcionando!');
          console.log('📄 Resposta:', response.body);
          return { url, auth: auth.name, response };
        } else if (response.statusCode === 401 || response.statusCode === 403) {
          console.log('🔒 Erro de autenticação');
          if (response.headers['www-authenticate']) {
            console.log('🔑 Tipo de auth necessário:', response.headers['www-authenticate']);
          }
        } else if (response.statusCode === 404) {
          console.log('❌ URL não encontrada');
        } else {
          console.log('⚠️  Resposta inesperada:', response.body);
        }
        
      } catch (error) {
        console.log(`❌ Erro: ${error.message}`);
      }
    }
  }
  
  console.log('\n' + '='.repeat(80));
  console.log('❌ Nenhuma configuração funcionou. Verifique:');
  console.log('1. Se o workflow está ativo no n8n');
  console.log('2. Se as credenciais estão corretas');
  console.log('3. Se a URL do webhook está correta');
  console.log('4. Se o n8n está acessível');
}

// Executar o teste
if (require.main === module) {
  testWebhook().catch(console.error);
}

module.exports = { testWebhook, config };