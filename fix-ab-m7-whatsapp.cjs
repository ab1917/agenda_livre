require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const fetch = require('node-fetch');

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY
);
const EVOLUTION_API_URL = process.env.VITE_EVOLUTION_API_URL;
const EVOLUTION_API_KEY = process.env.VITE_EVOLUTION_API_KEY;

const PROFESSIONAL_ID = '7498c2be-af39-4e8b-b087-2a08a15cbb47';
const INSTANCE_NAME = 'prof_7498c2be_af39_4e8b_b087_2a08a15cbb47';

async function fixWhatsAppConnection() {
  console.log('🔧 Iniciando correção da conexão WhatsApp para ab-m7...');
  
  try {
    // 1. Verificar se a instância existe na Evolution API
    console.log('📡 Verificando se a instância existe na Evolution API...');
    const checkResponse = await fetch(`${EVOLUTION_API_URL}/instance/fetchInstances`, {
      headers: { 'apikey': EVOLUTION_API_KEY }
    });
    
    const instances = await checkResponse.json();
    const instanceExists = instances.some(inst => inst.instance?.instanceName === INSTANCE_NAME);
    
    if (!instanceExists) {
      console.log('❌ Instância não existe na Evolution API. Criando nova instância...');
      
      // 2. Criar nova instância
      const createResponse = await fetch(`${EVOLUTION_API_URL}/instance/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': EVOLUTION_API_KEY
        },
        body: JSON.stringify({
          instanceName: INSTANCE_NAME,
          token: EVOLUTION_API_KEY,
          qrcode: true,
          integration: 'WHATSAPP-BAILEYS'
        })
      });
      
      const createResult = await createResponse.json();
      console.log('✅ Instância criada:', createResult);
      
      // Aguardar um pouco para a instância ser inicializada
      await new Promise(resolve => setTimeout(resolve, 3000));
    } else {
      console.log('✅ Instância já existe na Evolution API');
    }
    
    // 3. Obter QR Code
    console.log('📱 Obtendo QR Code...');
    const qrResponse = await fetch(`${EVOLUTION_API_URL}/instance/connect/${INSTANCE_NAME}`, {
      headers: { 'apikey': EVOLUTION_API_KEY }
    });
    
    if (!qrResponse.ok) {
      throw new Error(`Erro ao obter QR Code: ${qrResponse.status} ${qrResponse.statusText}`);
    }
    
    const qrData = await qrResponse.json();
    console.log('📱 Resposta da API:', qrData);
    
    if (qrData.base64) {
      // 4. Atualizar no banco de dados usando o ID da conexão
      console.log('💾 Atualizando QR Code no banco de dados...');
      console.log('📏 Tamanho do QR Code:', qrData.base64.length, 'caracteres');
      
      const { data: updateResult, error } = await supabase
        .from('whatsapp_connection')
        .update({
          qr_code: qrData.base64,
          status: 'qr_ready',
          updated_at: new Date().toISOString(),
          error_message: null
        })
        .eq('id', '9f44d25d-72dc-4472-b6f3-be42b0ba7d37')
        .select();
      
      if (error) {
        console.error('❌ Erro ao atualizar banco:', error);
      } else {
        console.log('✅ QR Code atualizado com sucesso no banco de dados!');
        console.log('📊 Resultado da atualização:', updateResult);
        console.log('📱 O QR Code agora deve aparecer na interface do usuário.');
        
        // Verificar se realmente foi salvo
        const { data: verifyData, error: verifyError } = await supabase
          .from('whatsapp_connection')
          .select('status, qr_code')
          .eq('professional_id', PROFESSIONAL_ID)
          .single();
          
        if (verifyError) {
          console.error('❌ Erro ao verificar dados:', verifyError);
        } else {
          console.log('🔍 Verificação - Status:', verifyData.status, '| QR Code:', verifyData.qr_code ? 'Presente' : 'Ausente');
        }
      }
    } else if (qrData.error) {
      console.error('❌ Erro da Evolution API:', qrData.error);
    } else {
      console.log('⚠️ QR Code não disponível. Resposta:', qrData);
    }
    
  } catch (error) {
    console.error('❌ Erro durante a correção:', error);
    
    // Atualizar status de erro no banco
    await supabase
      .from('whatsapp_connection')
      .update({
        status: 'error',
        error_message: error.message,
        updated_at: new Date().toISOString()
      })
      .eq('professional_id', PROFESSIONAL_ID);
  }
}

fixWhatsAppConnection().then(() => {
  console.log('🏁 Processo concluído!');
  process.exit(0);
});