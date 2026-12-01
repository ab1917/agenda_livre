const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Configuração do Supabase
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function testEvolutionAPI() {
  try {
    console.log('🔍 Buscando configuração da Evolution API...');
    
    // Buscar configuração do WhatsApp
    const { data: whatsappConnection, error } = await supabase
      .from('whatsapp_connection')
      .select('*')
      .eq('professional_id', '87aebc36-62b9-4481-bb3b-4b997b8149b2')
      .single();

    if (error) {
      console.error('❌ Erro ao buscar configuração:', error);
      return;
    }

    console.log('✅ Configuração encontrada:');
    console.log('   Instance:', whatsappConnection.instance_name);
    console.log('   API URL:', whatsappConnection.evolution_api_url);
    console.log('   Status:', whatsappConnection.connection_status);

    // Testar endpoint sendText diretamente
    const testMessage = {
      number: '5579996117137',
      text: 'Teste direto da Evolution API - ' + new Date().toLocaleString('pt-BR')
    };

    console.log('\n📤 Testando envio de mensagem...');
    console.log('Payload:', JSON.stringify(testMessage, null, 2));

    const response = await fetch(`${whatsappConnection.evolution_api_url}/message/sendText/${whatsappConnection.instance_name}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': whatsappConnection.evolution_api_key
      },
      body: JSON.stringify(testMessage)
    });

    console.log('\n📊 Resposta da API:');
    console.log('Status:', response.status);
    console.log('Status Text:', response.statusText);
    
    const responseText = await response.text();
    console.log('Body:', responseText);

    if (response.ok) {
      console.log('\n✅ Mensagem enviada com sucesso!');
    } else {
      console.log('\n❌ Erro no envio da mensagem');
    }

  } catch (error) {
    console.error('❌ Erro no teste:', error);
  }
}

testEvolutionAPI();