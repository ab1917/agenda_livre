const { createClient } = require('@supabase/supabase-js');
const fetch = require('node-fetch');
require('dotenv').config();

// Configurações do Supabase
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

// Configurações da Evolution API
const evolutionApiUrl = process.env.VITE_EVOLUTION_API_URL;
const evolutionApiKey = process.env.VITE_EVOLUTION_API_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function testFrontendStatus() {
  console.log('🔍 Testando como o frontend processa o status das instâncias...');
  
  try {
    // 1. Buscar dados do banco
    console.log('\n📊 1. Dados do banco de dados:');
    const { data: dbConnections, error: dbError } = await supabase
      .from('whatsapp_connection')
      .select('*');
    
    if (dbError) {
      console.error('❌ Erro ao buscar dados do banco:', dbError);
      return;
    }
    
    console.log('Conexões no banco:', dbConnections);
    
    // 2. Para cada instância, verificar status na Evolution API
    console.log('\n🔗 2. Status na Evolution API:');
    for (const connection of dbConnections) {
      const instanceName = connection.instance_name;
      console.log(`\n📱 Testando instância: ${instanceName}`);
      
      try {
        const response = await fetch(`${evolutionApiUrl}/instance/connectionState/${instanceName}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'apikey': evolutionApiKey
          }
        });
        
        const apiData = await response.json();
        console.log('Resposta da API:', JSON.stringify(apiData, null, 2));
        
        // Simular a lógica do frontend
        const isConnected = apiData?.instance?.state === 'open' || apiData?.state === 'open';
        const status = isConnected ? 'connected' : 'disconnected';
        
        console.log(`Status interpretado pelo frontend: ${status}`);
        console.log(`Banco mostra: ${connection.status}`);
        console.log(`Match: ${status === connection.status ? '✅' : '❌'}`);
        
      } catch (apiError) {
        console.error(`❌ Erro ao verificar API para ${instanceName}:`, apiError.message);
      }
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

testFrontendStatus();