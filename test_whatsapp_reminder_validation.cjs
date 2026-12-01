const https = require('https');
const http = require('http');

// Test data with a future appointment
const testPayload = {
  appointment_id: 'test-123',
  professional_id: 'test-prof-456'
};

console.log('🧪 Testando validação do workflow de lembrete WhatsApp...');
console.log('📤 Enviando payload:', JSON.stringify(testPayload, null, 2));

const postData = JSON.stringify(testPayload);

const options = {
  hostname: 'n8n.ab7digital.com.br',
  port: 443,
  path: '/webhook/whatsapp-reminder',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(postData)
  }
};

const req = https.request(options, (res) => {
  console.log(`📊 Status: ${res.statusCode}`);
  console.log(`📋 Headers:`, res.headers);
  
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log('📥 Resposta:');
    try {
      const response = JSON.parse(data);
      console.log(JSON.stringify(response, null, 2));
    } catch (e) {
      console.log(data);
    }
    
    if (res.statusCode === 200) {
      console.log('✅ Webhook respondeu com sucesso!');
    } else {
      console.log('❌ Webhook retornou erro');
    }
  });
});

req.on('error', (e) => {
  console.error('❌ Erro na requisição:', e.message);
});

req.write(postData);
req.end();

// Timeout para evitar que o script trave
setTimeout(() => {
  console.log('⏰ Timeout atingido');
  process.exit(0);
}, 10000);