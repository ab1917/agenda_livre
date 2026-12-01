#!/usr/bin/env node

// Script para testar o webhook do N8N diretamente
const https = require('https');
const http = require('http');

// URLs para testar
const WEBHOOK_URLS = [
  'https://n8n.ab7digital.com.br/webhook/evolution-api-multi/evolution-api/connection-status/test-instance',
  'https://n8n.ab7digital.com.br/webhook/evolution-api-multi/evolution-api/connection-status/test',
  'https://n8n.ab7digital.com.br/webhook/evolution-api-multi',
  'https://n8n.ab7digital.com.br/webhook/test'
];

// Função para fazer requisição HTTP/HTTPS
function makeRequest(url, method = 'GET', data = null) {
  return new Promise((resolve) => {
    const urlObj = new URL(url);
    const isHttps = urlObj.protocol === 'https:';
    const lib = isHttps ? https : http;
    
    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port || (isHttps ? 443 : 80),
      path: urlObj.pathname + urlObj.search,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'N8N-Webhook-Test/1.0'
      },
      timeout: 10000,
      rejectUnauthorized: false // Para certificados auto-assinados
    };
    
    if (data && method !== 'GET') {
      const postData = JSON.stringify(data);
      options.headers['Content-Length'] = Buffer.byteLength(postData);
    }
    
    const req = lib.request(options, (res) => {
      let responseData = '';
      
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      
      res.on('end', () => {
        resolve({
          success: res.statusCode < 400,
          statusCode: res.statusCode,
          statusMessage: res.statusMessage,
          headers: res.headers,
          data: responseData,
          url: url
        });
      });
    });
    
    req.on('error', (error) => {
      resolve({
        success: false,
        error: error.message,
        url: url
      });
    });
    
    req.on('timeout', () => {
      req.destroy();
      resolve({
        success: false,
        error: 'Request timeout',
        url: url
      });
    });
    
    if (data && method !== 'GET') {
      req.write(JSON.stringify(data));
    }
    
    req.end();
  });
}

// Função para testar um webhook específico
async function testWebhook(url, method = 'GET', testData = null) {
  console.log(`\n🔍 Testando: ${method} ${url}`);
  
  const result = await makeRequest(url, method, testData);
  
  if (result.success) {
    console.log(`✅ Status: ${result.statusCode} ${result.statusMessage}`);
    if (result.data) {
      console.log(`📄 Resposta: ${result.data.substring(0, 200)}${result.data.length > 200 ? '...' : ''}`);
    }
  } else {
    console.log(`❌ Erro: ${result.error || `${result.statusCode} ${result.statusMessage}`}`);
    if (result.data) {
      console.log(`📄 Resposta: ${result.data.substring(0, 200)}${result.data.length > 200 ? '...' : ''}`);
    }
  }
  
  return result;
}

// Função principal
async function main() {
  console.log('🚀 Iniciando teste dos webhooks N8N...');
  console.log('=' .repeat(60));
  
  const results = [];
  
  // Testar cada URL
  for (const url of WEBHOOK_URLS) {
    // Teste GET
    const getResult = await testWebhook(url, 'GET');
    results.push({ url, method: 'GET', ...getResult });
    
    // Teste POST com dados
    const postData = {
      instanceName: 'test-instance',
      event: 'connection.update',
      data: {
        state: 'open',
        qr: null
      }
    };
    
    const postResult = await testWebhook(url, 'POST', postData);
    results.push({ url, method: 'POST', ...postResult });
  }
  
  // Resumo dos resultados
  console.log('\n' + '=' .repeat(60));
  console.log('📊 RESUMO DOS TESTES');
  console.log('=' .repeat(60));
  
  const successful = results.filter(r => r.success);
  const failed = results.filter(r => !r.success);
  
  console.log(`✅ Sucessos: ${successful.length}/${results.length}`);
  console.log(`❌ Falhas: ${failed.length}/${results.length}`);
  
  if (successful.length > 0) {
    console.log('\n🎉 URLs que funcionaram:');
    successful.forEach(r => {
      console.log(`   ${r.method} ${r.url} → ${r.statusCode}`);
    });
  }
  
  if (failed.length > 0) {
    console.log('\n💥 URLs que falharam:');
    failed.forEach(r => {
      console.log(`   ${r.method} ${r.url} → ${r.error || r.statusCode}`);
    });
  }
  
  // Recomendações
  console.log('\n💡 RECOMENDAÇÕES:');
  if (successful.length === 0) {
    console.log('❌ Nenhum webhook funcionou. Possíveis causas:');
    console.log('   1. N8N não está rodando ou não está acessível');
    console.log('   2. Workflow não está ativo');
    console.log('   3. Configuração de webhook incorreta');
    console.log('   4. Problema de rede ou firewall');
  } else {
    console.log('✅ Alguns webhooks funcionaram!');
    console.log('   Use as URLs que retornaram status 200 ou 404 (404 pode indicar webhook inativo)');
  }
  
  console.log('\n🔧 Para resolver:');
  console.log('   1. Verifique se o N8N está rodando: https://n8n.ab7digital.com.br');
  console.log('   2. Ative o workflow manualmente no N8N');
  console.log('   3. Verifique os logs do N8N para erros');
}

// Executar se chamado diretamente
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { testWebhook, main };