const https = require('https');
const http = require('http');

// Configurações
const SUPABASE_URL = 'https://oujlbmfqsgwsxddgualz.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzI3MjU0NzQsImV4cCI6MjA0ODMwMTQ3NH0.YqJNhKJJJhYNJJhYqJNhKJJJhYNJJhYqJNhKJJJhYNJJhY';
const N8N_WEBHOOK_URL = 'https://n8n.ab7digital.com.br/webhook/whatsapp/confirmation';
const N8N_API_KEY = 'ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd';

// Função para fazer requisições HTTP/HTTPS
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
      headers: options.headers || {}
    };
    
    const req = client.request(requestOptions, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const jsonData = data ? JSON.parse(data) : {};
          resolve({ status: res.statusCode, data: jsonData, rawData: data });
        } catch (e) {
          resolve({ status: res.statusCode, data: null, rawData: data });
        }
      });
    });
    
    req.on('error', reject);
    
    if (options.body) {
      req.write(options.body);
    }
    
    req.end();
  });
}

// Função para verificar se o trigger está ativo
async function checkDatabaseTrigger() {
  console.log('\n🔍 Verificando trigger do banco de dados...');
  
  try {
    const response = await makeRequest(`${SUPABASE_URL}/rest/v1/rpc/check_trigger_exists`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      },
      body: JSON.stringify({
        trigger_name: 'appointment_confirmation_trigger'
      })
    });
    
    console.log('Status da verificação do trigger:', response.status);
    console.log('Resposta:', response.rawData);
    
    return response.status === 200;
  } catch (error) {
    console.error('❌ Erro ao verificar trigger:', error.message);
    return false;
  }
}

// Função para testar o webhook diretamente
async function testWebhookDirect() {
  console.log('\n📡 Testando webhook do n8n diretamente...');
  
  const testPayload = {
    appointment_id: 'test-appointment-' + Date.now(),
    professional_id: 'test-professional-456',
    client_phone: '5511999887766',
    client_name: 'João Silva Teste',
    service_name: 'Consulta de Teste',
    professional_name: 'Dr. Maria Santos',
    date: '2024-12-30',
    time: '14:30:00'
  };
  
  try {
    const response = await makeRequest(N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': N8N_API_KEY,
        'X-N8N-API-KEY': N8N_API_KEY
      },
      body: JSON.stringify(testPayload)
    });
    
    console.log('Status do webhook:', response.status);
    console.log('Resposta:', response.rawData);
    
    return response.status === 200;
  } catch (error) {
    console.error('❌ Erro ao testar webhook:', error.message);
    return false;
  }
}

// Função para testar a função Edge send-whatsapp
async function testEdgeFunction() {
  console.log('\n⚡ Testando função Edge send-whatsapp...');
  
  const testPayload = {
    instanceId: 'test-instance',
    number: '5511999887766',
    message: 'Teste de confirmação de agendamento via Edge Function',
    isGroup: false
  };
  
  try {
    const response = await makeRequest(`${SUPABASE_URL}/functions/v1/send-whatsapp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      },
      body: JSON.stringify(testPayload)
    });
    
    console.log('Status da função Edge:', response.status);
    console.log('Resposta:', response.rawData);
    
    return response.status === 200;
  } catch (error) {
    console.error('❌ Erro ao testar função Edge:', error.message);
    return false;
  }
}

// Função para verificar configurações do banco
async function checkDatabaseConfig() {
  console.log('\n🗄️ Verificando configurações do banco de dados...');
  
  try {
    // Verificar se existem profissionais com WhatsApp configurado
    const response = await makeRequest(`${SUPABASE_URL}/rest/v1/whatsapp_configs?select=*&limit=5`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      }
    });
    
    console.log('Status da consulta de configurações:', response.status);
    
    if (response.status === 200 && response.data) {
      console.log('Configurações WhatsApp encontradas:', response.data.length);
      if (response.data.length > 0) {
        console.log('Primeira configuração:', JSON.stringify(response.data[0], null, 2));
      }
    } else {
      console.log('Resposta:', response.rawData);
    }
    
    return response.status === 200;
  } catch (error) {
    console.error('❌ Erro ao verificar configurações:', error.message);
    return false;
  }
}

// Função para verificar conexões WhatsApp
async function checkWhatsAppConnections() {
  console.log('\n📱 Verificando conexões WhatsApp...');
  
  try {
    const response = await makeRequest(`${SUPABASE_URL}/rest/v1/whatsapp_connection?select=*&limit=5`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      }
    });
    
    console.log('Status da consulta de conexões:', response.status);
    
    if (response.status === 200 && response.data) {
      console.log('Conexões WhatsApp encontradas:', response.data.length);
      if (response.data.length > 0) {
        console.log('Primeira conexão:', JSON.stringify(response.data[0], null, 2));
      }
    } else {
      console.log('Resposta:', response.rawData);
    }
    
    return response.status === 200;
  } catch (error) {
    console.error('❌ Erro ao verificar conexões:', error.message);
    return false;
  }
}

// Função principal
async function main() {
  console.log('🧪 TESTE DO FLUXO DE CONFIRMAÇÃO WHATSAPP');
  console.log('==========================================');
  
  const results = {
    databaseConfig: false,
    whatsappConnections: false,
    databaseTrigger: false,
    webhookDirect: false,
    edgeFunction: false
  };
  
  // Executar todos os testes
  results.databaseConfig = await checkDatabaseConfig();
  results.whatsappConnections = await checkWhatsAppConnections();
  results.databaseTrigger = await checkDatabaseTrigger();
  results.webhookDirect = await testWebhookDirect();
  results.edgeFunction = await testEdgeFunction();
  
  // Resumo dos resultados
  console.log('\n📊 RESUMO DOS TESTES');
  console.log('====================');
  console.log('✅ Configurações do banco:', results.databaseConfig ? 'PASSOU' : 'FALHOU');
  console.log('✅ Conexões WhatsApp:', results.whatsappConnections ? 'PASSOU' : 'FALHOU');
  console.log('✅ Trigger do banco:', results.databaseTrigger ? 'PASSOU' : 'FALHOU');
  console.log('✅ Webhook direto:', results.webhookDirect ? 'PASSOU' : 'FALHOU');
  console.log('✅ Função Edge:', results.edgeFunction ? 'PASSOU' : 'FALHOU');
  
  const totalTests = Object.keys(results).length;
  const passedTests = Object.values(results).filter(Boolean).length;
  
  console.log(`\n🎯 RESULTADO FINAL: ${passedTests}/${totalTests} testes passaram`);
  
  if (passedTests === totalTests) {
    console.log('🎉 Todos os testes passaram! O fluxo de confirmação está configurado corretamente.');
  } else {
    console.log('⚠️  Alguns testes falharam. Verifique a configuração.');
  }
  
  console.log('\n📋 PRÓXIMOS PASSOS:');
  console.log('1. Verifique se há profissionais com WhatsApp configurado e conectado');
  console.log('2. Teste criando um agendamento real na página pública');
  console.log('3. Monitore os logs do n8n para verificar se o webhook está sendo chamado');
  console.log('4. Verifique a tabela automation_logs no Supabase');
}

// Executar o teste
main().catch(console.error);