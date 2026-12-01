const https = require('https');
const http = require('http');

// Configurações dos testes
const API_KEY = 'ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd';

const WEBHOOKS = {
  confirmation: 'https://n8n.ab7digital.com.br/webhook/whatsapp/confirmation',
  management: 'https://n8n.ab7digital.com.br/webhook/whatsapp/management',
  reminder: 'https://n8n.ab7digital.com.br/webhook/whatsapp/reminder'
};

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

// Teste do webhook de confirmação
async function testConfirmationWebhook() {
  console.log('\n📧 Testando webhook de confirmação...');
  console.log('URL:', WEBHOOKS.confirmation);
  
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
    console.log('\n📤 Enviando payload de confirmação:');
    console.log(JSON.stringify(testPayload, null, 2));
    
    const response = await makeRequest(
      WEBHOOKS.confirmation,
      options,
      JSON.stringify(testPayload)
    );
    
    console.log('\n📥 Resposta de confirmação:');
    console.log('Status:', response.statusCode);
    
    if (response.body) {
      try {
        const jsonBody = JSON.parse(response.body);
        console.log('Body:', JSON.stringify(jsonBody, null, 2));
      } catch (e) {
        console.log('Body:', response.body);
      }
    }
    
    return response.statusCode === 200;
    
  } catch (error) {
    console.error('❌ Erro no teste de confirmação:', error.message);
    return false;
  }
}

// Teste do webhook de gerenciamento
async function testManagementWebhook() {
  console.log('\n⚙️ Testando webhook de gerenciamento...');
  console.log('URL:', WEBHOOKS.management);
  
  const testPayloads = [
    {
      name: 'Cancelamento',
      payload: {
        appointment_id: 'test-appointment-123',
        action: 'cancel',
        client_phone: '5511999887766'
      }
    },
    {
      name: 'Reagendamento',
      payload: {
        appointment_id: 'test-appointment-123',
        action: 'reschedule',
        client_phone: '5511999887766',
        new_date: '2024-12-31',
        new_time: '15:30:00'
      }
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
  
  let allSuccess = true;
  
  for (const test of testPayloads) {
    try {
      console.log(`\n📤 Testando: ${test.name}`);
      console.log('Payload:', JSON.stringify(test.payload, null, 2));
      
      const response = await makeRequest(
        WEBHOOKS.management,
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
      
      if (response.statusCode !== 200) {
        allSuccess = false;
      }
      
    } catch (error) {
      console.log('❌ Erro:', error.message);
      allSuccess = false;
    }
  }
  
  return allSuccess;
}

// Teste do webhook de lembrete
async function testReminderWebhook() {
  console.log('\n🔔 Testando webhook de lembrete...');
  console.log('URL:', WEBHOOKS.reminder);
  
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
    console.log('\n📤 Enviando payload de lembrete:');
    console.log(JSON.stringify(testPayload, null, 2));
    
    const response = await makeRequest(
      WEBHOOKS.reminder,
      options,
      JSON.stringify(testPayload)
    );
    
    console.log('\n📥 Resposta de lembrete:');
    console.log('Status:', response.statusCode);
    
    if (response.body) {
      try {
        const jsonBody = JSON.parse(response.body);
        console.log('Body:', JSON.stringify(jsonBody, null, 2));
      } catch (e) {
        console.log('Body:', response.body);
      }
    }
    
    return response.statusCode === 200;
    
  } catch (error) {
    console.error('❌ Erro no teste de lembrete:', error.message);
    return false;
  }
}

// Teste de conectividade básica
async function testConnectivity() {
  console.log('\n🌐 Testando conectividade com n8n...');
  
  for (const [name, url] of Object.entries(WEBHOOKS)) {
    try {
      console.log(`\n📡 Testando ${name}: ${url}`);
      
      const options = {
        method: 'GET',
        headers: {
          'apikey': API_KEY,
          'X-N8N-API-KEY': API_KEY
        }
      };
      
      const response = await makeRequest(url, options);
      console.log(`Status: ${response.statusCode}`);
      
      if (response.statusCode === 405) {
        console.log('✅ Webhook está ativo (Method Not Allowed é esperado para GET)');
      } else if (response.statusCode === 200) {
        console.log('✅ Webhook está ativo');
      } else {
        console.log(`⚠️ Status inesperado: ${response.statusCode}`);
      }
      
    } catch (error) {
      console.error(`❌ Erro de conectividade para ${name}:`, error.message);
    }
  }
}

// Executar todos os testes
async function runAllTests() {
  console.log('🚀 Iniciando testes completos dos webhooks do n8n\n');
  console.log('=' .repeat(70));
  
  // Teste de conectividade
  await testConnectivity();
  
  console.log('\n' + '='.repeat(70));
  
  // Testes funcionais
  const results = {
    confirmation: await testConfirmationWebhook(),
    management: await testManagementWebhook(),
    reminder: await testReminderWebhook()
  };
  
  console.log('\n' + '='.repeat(70));
  console.log('📊 RESUMO DOS TESTES:');
  console.log('='.repeat(70));
  
  for (const [webhook, success] of Object.entries(results)) {
    const status = success ? '✅ PASSOU' : '❌ FALHOU';
    console.log(`${webhook.toUpperCase().padEnd(15)} | ${status}`);
  }
  
  const allPassed = Object.values(results).every(result => result);
  
  console.log('\n' + '='.repeat(70));
  if (allPassed) {
    console.log('🎉 TODOS OS TESTES PASSARAM!');
  } else {
    console.log('⚠️ ALGUNS TESTES FALHARAM - Verifique os logs acima');
  }
  console.log('='.repeat(70));
}

// Executar os testes
runAllTests().catch(console.error);