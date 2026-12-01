const axios = require('axios');

async function testSendMessage() {
  try {
    const apiUrl = 'https://evo.ab7digital.com.br';
    const instanceName = 'prof_87aebc36_62b9_4481_bb3b_4b997b8149b2';
    const apiKey = 'k7o5gf09ljvu7sny867qb';
    
    console.log('🧪 Testando envio de mensagem...');
    console.log('📡 URL:', `${apiUrl}/message/sendText/${instanceName}`);
    
    const response = await axios.post(`${apiUrl}/message/sendText/${instanceName}`, {
      number: '5579996117137',
      text: 'Teste de mensagem do workflow n8n'
    }, {
      headers: {
        'Content-Type': 'application/json',
        'apikey': apiKey
      },
      timeout: 10000
    });
    
    console.log('✅ Mensagem enviada com sucesso!');
    console.log('📊 Status:', response.status);
    console.log('📥 Resposta:', JSON.stringify(response.data, null, 2));
    
  } catch (error) {
    if (error.response) {
      console.log('❌ Erro na resposta:');
      console.log('📊 Status:', error.response.status);
      console.log('📥 Dados:', JSON.stringify(error.response.data, null, 2));
    } else {
      console.log('❌ Erro de rede:', error.message);
    }
  }
}

testSendMessage();