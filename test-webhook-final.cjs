const https = require('https');
const { URL } = require('url');
require('dotenv').config();

// Configurações do n8n
const n8nWebhookUrl = 'https://n8n.ab7digital.com.br/webhook/whatsapp/confirmation';
const n8nApiKey = 'ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd';

console.log('🔑 Chave de API do n8n:', n8nApiKey);
console.log('📡 URL do webhook:', n8nWebhookUrl);
console.log();

// Função para fazer requisições HTTPS
function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    
    const requestOptions = {
      hostname: urlObj.hostname,
      port: urlObj.port || 443,
      path: urlObj.pathname + urlObj.search,
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      }
    };

    const req = https.request(requestOptions, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve({ status: res.statusCode, data: jsonData });
        } catch (e) {
          resolve({ status: res.statusCode, data: data });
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

async function testWebhook() {
  console.log('🧪 TESTE DO WEBHOOK DE CONFIRMAÇÃO DO N8N');
  console.log('==========================================\n');

  // Payload de teste com dados de um profissional real
  const webhookPayload = {
    professional_id: 'cfa132bd-c693-44ab-9ea0-f9bcb715cdcd', // Abraão Silva
    professional_name: 'Abraão Silva',
    service_name: 'Consulta de Teste',
    appointment_date: '2024-01-15',
    appointment_time: '14:00',
    client_name: 'Cliente Teste',
    client_phone: '79996117137',
    confirmation_code: 'TEST123'
  };

  console.log('📋 Payload de teste:');
  console.log(JSON.stringify(webhookPayload, null, 2));
  console.log();

  try {
    console.log('📡 Enviando requisição para o webhook...');
    
    const response = await makeRequest(n8nWebhookUrl, {
      method: 'POST',
      headers: {
        'apikey': n8nApiKey,
        'Content-Type': 'application/json'
      },
      body: webhookPayload
    });

    console.log(`📊 Status da resposta: ${response.status}`);
    console.log('📄 Resposta do servidor:');
    console.log(JSON.stringify(response.data, null, 2));
    console.log();

    if (response.status === 200) {
      console.log('✅ SUCESSO: Webhook do n8n está funcionando corretamente!');
      console.log('🎯 O fluxo de confirmação está configurado e operacional.');
    } else if (response.status === 401) {
      console.log('❌ ERRO: Problema de autenticação. Verifique a chave de API do n8n.');
    } else if (response.status === 404) {
      console.log('❌ ERRO: Webhook não encontrado. Verifique a URL do webhook.');
    } else {
      console.log(`❌ ERRO: Resposta inesperada (${response.status}). Verifique a configuração do n8n.`);
    }

  } catch (error) {
    console.log('❌ ERRO na requisição:', error.message);
    console.log('🔍 Possíveis causas:');
    console.log('   - Servidor n8n não está acessível');
    console.log('   - Problema de conectividade de rede');
    console.log('   - URL do webhook incorreta');
  }

  console.log();
  console.log('📋 PRÓXIMOS PASSOS:');
  console.log('1. Se o teste passou, o webhook está configurado corretamente');
  console.log('2. Teste criando um agendamento real na página pública');
  console.log('3. Monitore os logs do n8n para verificar execução');
  console.log('4. Verifique se a mensagem chegou no WhatsApp do profissional');
}

testWebhook().catch(console.error);