#!/usr/bin/env node

// Script para verificar o status do webhook N8N após ativação manual
const https = require('https');
const http = require('http');

// Configurações
const WEBHOOK_URL = 'https://n8n.ab7digital.com.br/webhook/evolution-api-multi/evolution-api/connection-status/test-instance';
const N8N_BASE_URL = 'https://n8n.ab7digital.com.br';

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
        'User-Agent': 'N8N-Webhook-Verification/1.0'
      },
      timeout: 10000,
      rejectUnauthorized: false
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

// Função para verificar se N8N está acessível
async function checkN8NAccess() {
  console.log('🔍 Verificando acesso ao N8N...');
  
  const result = await makeRequest(N8N_BASE_URL);
  
  if (result.success) {
    console.log('✅ N8N está acessível');
    return true;
  } else {
    console.log('❌ N8N não está acessível:', result.error || result.statusCode);
    return false;
  }
}

// Função para verificar o webhook específico
async function checkWebhook() {
  console.log('🔍 Verificando webhook do WhatsApp...');
  
  const result = await makeRequest(WEBHOOK_URL, 'GET');
  
  console.log(`📊 Status: ${result.statusCode} ${result.statusMessage}`);
  
  if (result.data) {
    try {
      const jsonData = JSON.parse(result.data);
      console.log('📄 Resposta JSON:', JSON.stringify(jsonData, null, 2));
      
      if (jsonData.message && jsonData.message.includes('not registered')) {
        console.log('❌ Webhook ainda não está registrado - workflow não está ativo');
        return false;
      } else if (result.statusCode === 404) {
        console.log('❌ Webhook não encontrado - workflow pode não estar ativo');
        return false;
      } else if (result.statusCode === 405) {
        console.log('✅ Webhook está ativo! (Método não permitido é normal)');
        return true;
      } else if (result.statusCode === 200) {
        console.log('✅ Webhook está funcionando perfeitamente!');
        return true;
      }
    } catch (e) {
      console.log('📄 Resposta (não JSON):', result.data.substring(0, 200));
    }
  }
  
  return result.success;
}

// Função para testar com dados POST
async function testWebhookPost() {
  console.log('🔍 Testando webhook com dados POST...');
  
  const testData = {
    instanceName: 'test-instance',
    event: 'connection.update',
    data: {
      state: 'open',
      qr: null
    }
  };
  
  const result = await makeRequest(WEBHOOK_URL, 'POST', testData);
  
  console.log(`📊 Status POST: ${result.statusCode} ${result.statusMessage}`);
  
  if (result.data) {
    try {
      const jsonData = JSON.parse(result.data);
      console.log('📄 Resposta POST:', JSON.stringify(jsonData, null, 2));
    } catch (e) {
      console.log('📄 Resposta POST (não JSON):', result.data.substring(0, 200));
    }
  }
  
  return result.success || result.statusCode === 405;
}

// Função para gerar relatório
function generateReport(n8nAccess, webhookGet, webhookPost) {
  console.log('\n' + '=' .repeat(60));
  console.log('📋 RELATÓRIO DE STATUS DO WEBHOOK');
  console.log('=' .repeat(60));
  
  console.log(`🌐 N8N Acessível: ${n8nAccess ? '✅ SIM' : '❌ NÃO'}`);
  console.log(`🔗 Webhook GET: ${webhookGet ? '✅ FUNCIONANDO' : '❌ FALHOU'}`);
  console.log(`📤 Webhook POST: ${webhookPost ? '✅ FUNCIONANDO' : '❌ FALHOU'}`);
  
  console.log('\n🎯 DIAGNÓSTICO:');
  
  if (!n8nAccess) {
    console.log('❌ N8N não está acessível - verifique se o serviço está rodando');
  } else if (!webhookGet && !webhookPost) {
    console.log('❌ Webhook não está funcionando - workflow provavelmente não está ativo');
    console.log('💡 SOLUÇÃO: Ative o workflow manualmente no N8N');
  } else if (webhookGet || webhookPost) {
    console.log('✅ Webhook está funcionando!');
    console.log('🎉 O workflow está ativo e pronto para receber requisições');
  }
  
  console.log('\n🔗 URLs importantes:');
  console.log(`   N8N Interface: ${N8N_BASE_URL}`);
  console.log(`   Webhook URL: ${WEBHOOK_URL}`);
  
  console.log('\n📚 Próximos passos:');
  if (webhookGet || webhookPost) {
    console.log('   1. Execute: node test-whatsapp-fixes.js');
    console.log('   2. Teste a criação de instâncias WhatsApp');
    console.log('   3. Verifique a integração com Supabase');
  } else {
    console.log('   1. Acesse o N8N e ative o workflow manualmente');
    console.log('   2. Consulte: manual_workflow_activation_guide.md');
    console.log('   3. Execute este script novamente após ativação');
  }
}

// Função principal
async function main() {
  console.log('🚀 Verificando status do webhook N8N...');
  console.log('🔗 URL do webhook:', WEBHOOK_URL);
  console.log('=' .repeat(60));
  
  try {
    // Verificar acesso ao N8N
    const n8nAccess = await checkN8NAccess();
    
    // Verificar webhook GET
    const webhookGet = await checkWebhook();
    
    // Verificar webhook POST
    const webhookPost = await testWebhookPost();
    
    // Gerar relatório
    generateReport(n8nAccess, webhookGet, webhookPost);
    
    // Código de saída
    if (webhookGet || webhookPost) {
      console.log('\n🎉 Verificação concluída com sucesso!');
      process.exit(0);
    } else {
      console.log('\n⚠️  Verificação concluída com problemas.');
      process.exit(1);
    }
    
  } catch (error) {
    console.error('💥 Erro durante verificação:', error.message);
    process.exit(1);
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  main();
}

module.exports = { main, checkWebhook, testWebhookPost };