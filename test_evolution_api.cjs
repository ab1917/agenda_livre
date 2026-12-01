const axios = require('axios');

async function testEvolutionAPI() {
  try {
    console.log('🔍 Testando Evolution API diretamente...');
    const apiUrl = 'https://evo.ab7digital.com.br';
    const apiKey = 'k7o5gf09ljvu7sny867qb';
    
    // Test different endpoint formats
    const endpoints = [
      '/message/sendText',
      '/sendText',
      '/api/sendText',
      '/message/text',
      '/text'
    ];
    
    for (const endpoint of endpoints) {
      console.log(`\n📡 Testando endpoint: ${endpoint}`);
      
      try {
        const response = await axios.post(`${apiUrl}${endpoint}`, {
          number: '5579996117137',
          text: 'Teste de endpoint',
          instance: 'prof_87aebc36_62b9_4481_bb3b_4b997b8149b2'
        }, {
          headers: {
            'Content-Type': 'application/json',
            'apikey': apiKey
          },
          timeout: 5000
        });
        
        console.log(`✅ Sucesso! Status: ${response.status}`);
        console.log(`📥 Resposta:`, response.data);
        console.log(`🎯 Endpoint correto encontrado: ${endpoint}`);
        break;
        
      } catch (error) {
        if (error.response) {
          console.log(`❌ Status: ${error.response.status}`);
          if (error.response.data && error.response.data.message) {
            console.log(`📥 Erro:`, error.response.data.message);
          }
        } else if (error.code === 'ECONNABORTED') {
          console.log(`⏱️ Timeout`);
        } else {
          console.log(`❌ Erro:`, error.message);
        }
      }
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error.message);
  }
}

testEvolutionAPI();