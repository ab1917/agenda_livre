// Script para testar a chave de API do N8N
const https = require('https');

// Configurações do N8N
const N8N_CONFIG = {
  BASE_URL: 'https://n8n.ab7digital.com.br',
  API_KEY: 'ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd'
};

// Função para fazer requisição HTTPS
function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    
    const requestOptions = {
      hostname: urlObj.hostname,
      port: urlObj.port || 443,
      path: urlObj.pathname + urlObj.search,
      method: options.method || 'GET',
      headers: {
        'X-N8N-API-KEY': N8N_CONFIG.API_KEY,
        'Content-Type': 'application/json',
        'User-Agent': 'N8N-API-Test/1.0',
        ...options.headers
      },
      rejectUnauthorized: false
    };
    
    if (options.body) {
      const bodyData = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
      requestOptions.headers['Content-Length'] = Buffer.byteLength(bodyData);
    }
    
    const req = https.request(requestOptions, (res) => {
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
      const bodyData = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
      req.write(bodyData);
    }
    
    req.end();
  });
}

async function testN8NApiKey() {
  console.log('🔑 === TESTE DA CHAVE DE API DO N8N ===');
  console.log('');
  console.log('📋 Configurações:');
  console.log(`   URL Base: ${N8N_CONFIG.BASE_URL}`);
  console.log(`   Chave API: ${N8N_CONFIG.API_KEY.substring(0, 10)}...`);
  console.log('');
  
  try {
    // Teste 1: Verificar acesso básico ao N8N
    console.log('🔍 === TESTE 1: ACESSO BÁSICO AO N8N ===');
    const basicResponse = await makeRequest(`${N8N_CONFIG.BASE_URL}`);
    console.log(`📊 Status: ${basicResponse.status}`);
    console.log(`📄 Resposta: ${typeof basicResponse.data === 'string' ? basicResponse.data.substring(0, 100) + '...' : JSON.stringify(basicResponse.data)}`);
    console.log('');
    
    // Teste 2: Testar endpoint da API com chave
    console.log('🔍 === TESTE 2: ENDPOINT DA API ===');
    const apiResponse = await makeRequest(`${N8N_CONFIG.BASE_URL}/api/v1/workflows`);
    console.log(`📊 Status: ${apiResponse.status}`);
    console.log(`📄 Resposta:`, apiResponse.data);
    console.log('');
    
    // Teste 3: Testar endpoint de health check
    console.log('🔍 === TESTE 3: HEALTH CHECK ===');
    const healthResponse = await makeRequest(`${N8N_CONFIG.BASE_URL}/healthz`);
    console.log(`📊 Status: ${healthResponse.status}`);
    console.log(`📄 Resposta:`, healthResponse.data);
    console.log('');
    
    // Teste 4: Testar endpoint de credenciais
    console.log('🔍 === TESTE 4: CREDENCIAIS ===');
    const credentialsResponse = await makeRequest(`${N8N_CONFIG.BASE_URL}/api/v1/credentials`);
    console.log(`📊 Status: ${credentialsResponse.status}`);
    console.log(`📄 Resposta:`, credentialsResponse.data);
    console.log('');
    
    // Análise dos resultados
    console.log('📊 === ANÁLISE DOS RESULTADOS ===');
    
    if (apiResponse.status === 200) {
      console.log('✅ Chave de API está funcionando!');
      console.log(`📋 Workflows encontrados: ${apiResponse.data?.data?.length || 0}`);
    } else if (apiResponse.status === 401) {
      console.log('❌ Chave de API inválida ou expirada');
    } else if (apiResponse.status === 403) {
      console.log('❌ Chave de API sem permissões suficientes');
    } else {
      console.log(`⚠️  Status inesperado: ${apiResponse.status}`);
    }
    
  } catch (error) {
    console.log('💥 Erro durante o teste:', error.message);
  }
  
  console.log('');
  console.log('📊 === TESTE CONCLUÍDO ===');
}

// Executar teste
testN8NApiKey().catch(console.error);