const https = require('https');
const http = require('http');

// URLs para testar
const urls = [
  'https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/stripe-webhook',
  'https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/stripe-webhook-fixed',
  'https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/create-checkout-session',
  'https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/cancel-subscription',
  'https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/resume-subscription'
];

function testUrl(url) {
  return new Promise((resolve) => {
    const urlObj = new URL(url);
    const client = urlObj.protocol === 'https:' ? https : http;
    
    const req = client.request({
      hostname: urlObj.hostname,
      port: urlObj.port,
      path: urlObj.pathname,
      method: 'GET',
      timeout: 5000
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({
          url,
          status: res.statusCode,
          statusText: res.statusMessage,
          headers: res.headers,
          body: data.substring(0, 200) // Primeiros 200 caracteres
        });
      });
    });
    
    req.on('error', (error) => {
      resolve({
        url,
        status: 'ERROR',
        error: error.message
      });
    });
    
    req.on('timeout', () => {
      req.destroy();
      resolve({
        url,
        status: 'TIMEOUT',
        error: 'Request timeout'
      });
    });
    
    req.end();
  });
}

async function testAllUrls() {
  console.log('🧪 Testando existência das Edge Functions...');
  console.log('📍 Projeto Supabase: oujlbmfqsgwsxddgualz');
  console.log('');
  
  for (const url of urls) {
    console.log(`🔍 Testando: ${url}`);
    
    const result = await testUrl(url);
    
    if (result.status === 'ERROR' || result.status === 'TIMEOUT') {
      console.log(`❌ ${result.status}: ${result.error}`);
    } else {
      console.log(`📊 Status: ${result.status} ${result.statusText}`);
      
      // Analisar o tipo de resposta
      if (result.status === 404) {
        console.log('❌ Função não encontrada (404)');
      } else if (result.status === 200) {
        console.log('✅ Função existe e responde');
      } else if (result.status === 405) {
        console.log('✅ Função existe (método não permitido)');
      } else if (result.status >= 400 && result.status < 500) {
        console.log('⚠️ Função existe mas há erro de cliente');
      } else if (result.status >= 500) {
        console.log('⚠️ Função existe mas há erro de servidor');
      }
      
      // Mostrar parte do corpo da resposta se houver
      if (result.body && result.body.trim()) {
        console.log(`📄 Resposta: ${result.body.trim()}`);
      }
    }
    
    console.log('');
  }
  
  console.log('📋 RESUMO:');
  console.log('- Se todas retornaram 404: Nenhuma Edge Function foi deployada');
  console.log('- Se algumas retornaram 200/405: Algumas funções existem');
  console.log('- Se houve erro de conexão: Problema de rede ou URL incorreta');
  console.log('');
  console.log('🔧 Próximos passos:');
  console.log('1. Se 404: Deploy manual via dashboard do Supabase');
  console.log('2. Se 200/405: Verificar configuração do webhook no Stripe');
  console.log('3. Se erro: Verificar URL do projeto Supabase');
}

testAllUrls().catch(console.error);