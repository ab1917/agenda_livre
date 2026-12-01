// Script para testar diferentes métodos de autenticação do N8N
const https = require('https');

// Configurações do N8N
const N8N_CONFIG = {
  BASE_URL: 'https://n8n.ab7digital.com.br',
  API_KEY: 'ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd',
  USERNAME: 'abmessias.ti@gmail.com',
  PASSWORD: 'L@ranjeiras777'
};

// Função para fazer requisição HTTPS
function makeRequest(url, authMethod, options = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    
    const requestOptions = {
      hostname: urlObj.hostname,
      port: urlObj.port || 443,
      path: urlObj.pathname + urlObj.search,
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'N8N-Auth-Test/1.0',
        ...options.headers
      },
      rejectUnauthorized: false
    };
    
    // Aplicar método de autenticação
    switch (authMethod) {
      case 'api_key':
        requestOptions.headers['X-N8N-API-KEY'] = N8N_CONFIG.API_KEY;
        break;
      case 'basic_auth':
        const auth = Buffer.from(`${N8N_CONFIG.USERNAME}:${N8N_CONFIG.PASSWORD}`).toString('base64');
        requestOptions.headers['Authorization'] = `Basic ${auth}`;
        break;
      case 'combined':
        const authCombined = Buffer.from(`${N8N_CONFIG.USERNAME}:${N8N_CONFIG.PASSWORD}`).toString('base64');
        requestOptions.headers['Authorization'] = `Basic ${authCombined}`;
        requestOptions.headers['X-N8N-API-KEY'] = N8N_CONFIG.API_KEY;
        break;
      case 'none':
        // Sem autenticação
        break;
    }
    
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

async function testN8NAuthentication() {
  console.log('🔐 === TESTE DE AUTENTICAÇÃO DO N8N ===');
  console.log('');
  console.log('📋 Configurações:');
  console.log(`   URL Base: ${N8N_CONFIG.BASE_URL}`);
  console.log(`   Chave API: ${N8N_CONFIG.API_KEY.substring(0, 10)}...`);
  console.log(`   Usuário: ${N8N_CONFIG.USERNAME}`);
  console.log('');
  
  const authMethods = [
    { name: 'Sem Autenticação', method: 'none' },
    { name: 'Chave de API', method: 'api_key' },
    { name: 'Autenticação Básica', method: 'basic_auth' },
    { name: 'Combinada (Basic + API Key)', method: 'combined' }
  ];
  
  try {
    for (const authMethod of authMethods) {
      console.log(`🔍 === TESTE: ${authMethod.name.toUpperCase()} ===`);
      
      const response = await makeRequest(
        `${N8N_CONFIG.BASE_URL}/api/v1/workflows`,
        authMethod.method
      );
      
      console.log(`📊 Status: ${response.status}`);
      console.log(`📄 Resposta:`, response.data);
      
      if (response.status === 200) {
        console.log(`✅ ${authMethod.name} funcionou!`);
        if (response.data?.data) {
          console.log(`📋 Workflows encontrados: ${response.data.data.length}`);
        }
      } else if (response.status === 401) {
        console.log(`❌ ${authMethod.name} - não autorizado`);
      } else if (response.status === 403) {
        console.log(`❌ ${authMethod.name} - sem permissões`);
      } else {
        console.log(`⚠️  ${authMethod.name} - status inesperado: ${response.status}`);
      }
      
      console.log('');
    }
    
    // Teste adicional: webhook sem autenticação
    console.log('🔍 === TESTE ADICIONAL: WEBHOOK ===');
    const webhookResponse = await makeRequest(
      `${N8N_CONFIG.BASE_URL}/webhook/evolution-api-multi`,
      'none',
      { method: 'GET' }
    );
    
    console.log(`📊 Status: ${webhookResponse.status}`);
    console.log(`📄 Resposta:`, webhookResponse.data);
    
    if (webhookResponse.status === 404 && webhookResponse.data?.message?.includes('not registered')) {
      console.log('⚠️  Webhook não registrado - workflow pode estar inativo');
    } else if (webhookResponse.status === 200) {
      console.log('✅ Webhook está funcionando!');
    }
    
  } catch (error) {
    console.log('💥 Erro durante o teste:', error.message);
  }
  
  console.log('');
  console.log('📊 === TESTE CONCLUÍDO ===');
}

// Executar teste
testN8NAuthentication().catch(console.error);