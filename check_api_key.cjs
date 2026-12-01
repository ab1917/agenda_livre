const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

async function checkApiKey() {
  try {
    console.log('🔍 Verificando chave da API para professional_id: 87aebc36-62b9-4481-bb3b-4b997b8149b2');
    
    const { data, error } = await supabase
      .from('whatsapp_connection')
      .select('*')
      .eq('professional_id', '87aebc36-62b9-4481-bb3b-4b997b8149b2')
      .eq('status', 'connected')
      .single();
    
    if (error) {
      console.error('❌ Erro ao buscar conexão:', error);
      return;
    }
    
    if (!data) {
      console.log('❌ Nenhuma conexão encontrada');
      return;
    }
    
    console.log('✅ Conexão encontrada:');
    console.log('   Instance Name:', data.instance_name);
    console.log('   Evolution API URL:', data.evolution_api_url);
    console.log('   Evolution API Key:', data.evolution_api_key ? `${data.evolution_api_key.substring(0, 5)}...${data.evolution_api_key.substring(data.evolution_api_key.length - 5)}` : 'Não configurada');
    console.log('   Status:', data.status);
    console.log('   Professional ID:', data.professional_id);
    
  } catch (error) {
    console.error('❌ Erro geral:', error.message);
  }
}

checkApiKey();