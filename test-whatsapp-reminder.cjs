const https = require('https');
const http = require('http');

// Configurações do teste
const N8N_WEBHOOK_URL = 'https://n8n.ab7digital.com.br/webhook/whatsapp/reminder';
const API_KEY = 'ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd';

// Função para fazer requisição HTTP/HTTPS
function makeRequest(url, options, data) {
  return new Promise((resolve, reject) => {
    const isHttps = url.startsWith('https');
    const client = isHttps ? https : http;
    
    const req = client.request(url, options, (res) => {
      let responseData = '';
      
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: responseData
        });
      });
    });
    
    req.on('error', (error) => {
      reject(error);
    });
    
    if (data) {
      req.write(data);
    }
    
    req.end();
  });
}

// Teste do webhook de lembrete
async function testReminderWebhook() {
  console.log('🔔 Testando webhook de lembrete do WhatsApp...');
  console.log('URL:', N8N_WEBHOOK_URL);
  
  const testPayload = {
    appointment_id: 'test-appointment-123',
    professional_id: 'test-professional-456',
    client_phone: '5511999887766',
    client_name: 'João Silva',
    service_name: 'Consulta Médica',
    professional_name: 'Dr. Maria Santos',
    date: '2024-12-30',
    time: '14:30:00'
  };
  
  const options = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': API_KEY,
      'X-N8N-API-KEY': API_KEY
    }
  };
  
  try {
    console.log('\n📤 Enviando payload de teste:');
    console.log(JSON.stringify(testPayload, null, 2));
    
    const response = await makeRequest(
      N8N_WEBHOOK_URL,
      options,
      JSON.stringify(testPayload)
    );
    
    console.log('\n📥 Resposta recebida:');
    console.log('Status:', response.statusCode);
    console.log('Headers:', JSON.stringify(response.headers, null, 2));
    
    if (response.body) {
      try {
        const jsonBody = JSON.parse(response.body);
        console.log('Body (JSON):', JSON.stringify(jsonBody, null, 2));
      } catch (e) {
        console.log('Body (Text):', response.body);
      }
    }
    
    if (response.statusCode === 200) {
      console.log('\n✅ Teste de lembrete bem-sucedido!');
    } else {
      console.log('\n❌ Teste de lembrete falhou!');
    }
    
  } catch (error) {
    console.error('\n❌ Erro no teste de lembrete:', error.message);
  }
}

// Teste de validação de dados obrigatórios
async function testValidationErrors() {
  console.log('\n🔍 Testando validação de dados obrigatórios...');
  
  const invalidPayloads = [
    {
      name: 'Sem appointment_id',
      payload: {
        professional_id: 'test-professional-456',
        client_phone: '5511999887766'
      }
    },
    {
      name: 'Sem professional_id',
      payload: {
        appointment_id: 'test-appointment-123',
        client_phone: '5511999887766'
      }
    },
    {
      name: 'Payload vazio',
      payload: {}
    }
  ];
  
  const options = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': API_KEY,
      'X-N8N-API-KEY': API_KEY
    }
  };
  
  for (const test of invalidPayloads) {
    try {
      console.log(`\n📤 Testando: ${test.name}`);
      console.log('Payload:', JSON.stringify(test.payload, null, 2));
      
      const response = await makeRequest(
        N8N_WEBHOOK_URL,
        options,
        JSON.stringify(test.payload)
      );
      
      console.log('Status:', response.statusCode);
      
      if (response.body) {
        try {
          const jsonBody = JSON.parse(response.body);
          console.log('Resposta:', JSON.stringify(jsonBody, null, 2));
        } catch (e) {
          console.log('Resposta:', response.body);
        }
      }
      
    } catch (error) {
      console.log('Erro esperado:', error.message);
    }
  }
}

// Executar todos os testes
async function runAllTests() {
  console.log('🚀 Iniciando testes do webhook de lembrete do n8n\n');
  console.log('=' .repeat(60));
  
  await testReminderWebhook();
  await testValidationErrors();
  
  console.log('\n' + '='.repeat(60));
  console.log('✅ Testes concluídos!');
}

// Executar os testes
runAllTests().catch(console.error);