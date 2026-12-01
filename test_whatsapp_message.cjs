const fetch = require('node-fetch');
const fs = require('fs');
const path = require('path');

// Carregar variáveis do .env
const envPath = path.resolve(process.cwd(), '.env');
const envContent = fs.readFileSync(envPath, 'utf8');
envContent.split('\n').forEach(line => {
  const match = line.match(/^([^=]+)=(.*)$/);
  if (match) {
    const key = match[1].trim();
    const value = match[2].trim().replace(/^['"]|['"]$/g, '');
    if (key && value) {
      process.env[key] = value;
    }
  }
});

async function testWhatsAppMessage() {
  try {
    const instanceName = 'prof_87aebc36_62b9_4481_bb3b_4b997b8149b2';
    const testPhone = '557998575261';
    const testMessage = '🧪 **TESTE DE INTEGRAÇÃO WHATSAPP**\n\n✅ Esta mensagem confirma que a integração está funcionando!\n\n📅 Sistema: Agenda Livre\n⏰ Data/Hora: ' + new Date().toLocaleString('pt-BR') + '\n\n🎉 Sucesso na integração!';
    
    console.log('📱 Enviando mensagem de teste...');
    console.log('   Instância:', instanceName);
    console.log('   Telefone:', testPhone);
    console.log('   API URL:', process.env.EVOLUTION_API_URL);
    
    const url = `${process.env.EVOLUTION_API_URL}/message/sendText/${instanceName}`;
    console.log('   Endpoint:', url);
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'apikey': process.env.EVOLUTION_API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        number: testPhone,
        text: testMessage
      })
    });
    
    const result = await response.json();
    
    console.log('📤 Resposta da API:');
    console.log('   Status:', response.status);
    console.log('   OK:', response.ok);
    console.log('   Resultado:', JSON.stringify(result, null, 2));
    
    if (response.ok) {
      console.log('🎉 MENSAGEM ENVIADA COM SUCESSO!');
      console.log('📧 ID da mensagem:', result.key?.id || 'N/A');
      console.log('💡 Verifique se a mensagem foi recebida no WhatsApp');
    } else {
      console.log('❌ ERRO AO ENVIAR MENSAGEM');
      console.log('Detalhes do erro:', result);
    }
    
  } catch (error) {
    console.error('❌ Erro fatal:', error.message);
  }
}

testWhatsAppMessage();