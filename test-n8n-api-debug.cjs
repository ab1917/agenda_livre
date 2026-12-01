#!/usr/bin/env node

/**
 * Script para debugar problemas de API do N8N
 * Testa diferentes endpoints e métodos de autenticação
 */

const https = require('https');
const http = require('http');

const N8N_BASE_URL = 'https://n8n.ab7digital.com.br';
const API_KEY = 'ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd';

/**
 * Função para fazer requisições HTTP/HTTPS
 */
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
        'User-Agent': 'N8N-Debug-Script/1.0',
        'Accept': 'application/json',
        ...options.headers
      }
    };

    const req = client.request(requestOptions, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          statusMessage: res.statusMessage,
          headers: res.headers,
          data: data
        });
      });
    });
    
    req.on('error', (error) => {
      reject(error);
    });
    
    if (options.body) {
      req.write(options.body);
    }
    
    req.end();
  });
}

/**
 * Testa diferentes endpoints do N8N
 */
async function testN8NEndpoints() {
  console.log('🔍 Testando endpoints do N8N...');
  console.log('🔗 Base URL:', N8N_BASE_URL);
  console.log('🔑 API Key:', API_KEY.substring(0, 10) + '...');
  console.log('');

  const tests = [
    {
      name: 'Homepage (sem auth)',
      url: `${N8N_BASE_URL}/`,
      headers: {}
    },
    {
      name: 'Health Check',
      url: `${N8N_BASE_URL}/healthz`,
      headers: {}
    },
    {
      name: 'API Info',
      url: `${N8N_BASE_URL}/api/v1`,
      headers: {}
    },
    {
      name: 'API Info com API Key',
      url: `${N8N_BASE_URL}/api/v1`,
      headers: {
        'X-N8N-API-KEY': API_KEY
      }
    },
    {
      name: 'Workflows (sem auth)',
      url: `${N8N_BASE_URL}/api/v1/workflows`,
      headers: {}
    },
    {
      name: 'Workflows com API Key',
      url: `${N8N_BASE_URL}/api/v1/workflows`,
      headers: {
        'X-N8N-API-KEY': API_KEY
      }
    },
    {
      name: 'Webhook Test',
      url: `${N8N_BASE_URL}/webhook/evolution-api-multi`,
      headers: {},
      method: 'GET'
    },
    {
      name: 'Webhook Test com API Key',
      url: `${N8N_BASE_URL}/webhook/evolution-api-multi`,
      headers: {
        'X-N8N-API-KEY': API_KEY
      },
      method: 'GET'
    }
  ];

  for (const test of tests) {
    try {
      console.log(`\n📋 Testando: ${test.name}`);
      console.log(`🔗 URL: ${test.url}`);
      
      const response = await makeRequest(test.url, {
        method: test.method || 'GET',
        headers: test.headers
      });
      
      console.log(`✅ Status: ${response.statusCode} ${response.statusMessage}`);
      
      // Mostrar headers relevantes
      if (response.headers['content-type']) {
        console.log(`📄 Content-Type: ${response.headers['content-type']}`);
      }
      
      // Mostrar dados se for JSON e não muito grande
      if (response.data && response.data.length < 500) {
        try {
          const jsonData = JSON.parse(response.data);
          console.log('📊 Response:', JSON.stringify(jsonData, null, 2));
        } catch (e) {
          console.log('📊 Response (text):', response.data.substring(0, 200));
        }
      } else if (response.data) {
        console.log(`📊 Response size: ${response.data.length} characters`);
      }
      
    } catch (error) {
      console.log(`❌ Erro: ${error.message}`);
    }
  }
}

/**
 * Função principal
 */
async function main() {
  try {
    await testN8NEndpoints();
    
    console.log('\n🎯 Resumo dos testes:');
    console.log('- Se todos os endpoints retornaram 401, a API Key está inválida');
    console.log('- Se alguns endpoints funcionaram, pode ser problema de permissões');
    console.log('- Se o webhook retornou 404, o workflow não está ativo');
    console.log('\n💡 Próximos passos:');
    console.log('1. Verificar se a API Key está correta no painel do N8N');
    console.log('2. Gerar uma nova API Key se necessário');
    console.log('3. Verificar se os workflows estão ativos');
    
  } catch (error) {
    console.error('❌ Erro geral:', error.message);
    process.exit(1);
  }
}

// Executar o script
main();