// Script para forçar desconexão completa e gerar QR Code novo
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const evolutionUrl = process.env.EVOLUTION_API_URL;
const evolutionKey = process.env.EVOLUTION_API_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Variáveis de ambiente SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórias');
  process.exit(1);
}

if (!evolutionUrl || !evolutionKey) {
  console.error('❌ Variáveis de ambiente EVOLUTION_API_URL e EVOLUTION_API_KEY são obrigatórias');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function makeEvolutionRequest(endpoint, method = 'GET', body = null) {
  try {
    const url = `${evolutionUrl}${endpoint}`;
    console.log(`🔄 ${method} ${url}`);
    
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json',
        'apikey': evolutionKey
      }
    };
    
    if (body) {
      options.body = JSON.stringify(body);
    }
    
    const response = await fetch(url, options);
    const responseText = await response.text();
    
    let data;
    try {
      data = JSON.parse(responseText);
    } catch {
      data = { message: responseText };
    }
    
    if (!response.ok) {
      console.error(`❌ Erro ${response.status}:`, data.message || responseText);
      return { success: false, error: data.message || `Erro ${response.status}`, data };
    }
    
    return { success: true, data };
  } catch (error) {
    console.error('❌ Erro na requisição:', error.message);
    return { success: false, error: error.message };
  }
}

async function forceFreshQR() {
  const instanceName = 'prof_7498c2be_af39_4e8b_b087_2a08a15cbb47';
  
  console.log('🔧 FORÇANDO DESCONEXÃO COMPLETA E QR CODE NOVO');
  console.log('📱 Instância:', instanceName);
  console.log('=' .repeat(60));
  
  try {
    // 1. Logout forçado
    console.log('\n1. 🚪 Fazendo logout forçado...');
    const logoutResult = await makeEvolutionRequest(`/instance/logout/${instanceName}`, 'DELETE');
    if (logoutResult.success) {
      console.log('✅ Logout realizado');
    } else {
      console.log('⚠️ Logout falhou (pode ser normal se já desconectado)');
    }
    
    // 2. Deletar instância completamente
    console.log('\n2. 🗑️ Deletando instância completamente...');
    const deleteResult = await makeEvolutionRequest(`/instance/delete/${instanceName}`, 'DELETE');
    if (deleteResult.success) {
      console.log('✅ Instância deletada');
    } else {
      console.log('⚠️ Delete falhou (pode ser normal se não existir)');
    }
    
    // 3. Aguardar limpeza
    console.log('\n3. ⏳ Aguardando limpeza (10 segundos)...');
    await new Promise(resolve => setTimeout(resolve, 10000));
    
    // 4. Criar instância completamente nova
    console.log('\n4. 🆕 Criando instância completamente nova...');
    const createResult = await makeEvolutionRequest('/instance/create', 'POST', {
      instanceName: instanceName,
      token: 'agenda_livre_token_' + Date.now(), // Token único
      qrcode: true,
      webhook: process.env.N8N_WEBHOOK_URL || 'https://n8n.agendalivre.com.br/webhook/whatsapp',
      webhookByEvents: false,
      webhookBase64: false,
      markMessagesRead: true
    });
    
    if (!createResult.success) {
      console.error('❌ Falha ao criar nova instância:', createResult.error);
      return;
    }
    
    console.log('✅ Nova instância criada');
    
    // 5. Aguardar inicialização
    console.log('\n5. ⏳ Aguardando inicialização (5 segundos)...');
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // 6. Gerar QR Code
    console.log('\n6. 📱 Gerando QR Code novo...');
    const qrResult = await makeEvolutionRequest(`/instance/connect/${instanceName}`);
    
    if (!qrResult.success) {
      console.error('❌ Falha ao gerar QR Code:', qrResult.error);
      return;
    }
    
    let qrCode = null;
    if (qrResult.data) {
      qrCode = qrResult.data.qrcode || qrResult.data.base64 || qrResult.data.qr;
      
      if (qrResult.data.instance && qrResult.data.instance.qrcode) {
        qrCode = qrResult.data.instance.qrcode;
      }
    }
    
    if (!qrCode) {
      console.log('⚠️ QR Code não retornado imediatamente. Tentando novamente...');
      
      // Aguardar mais um pouco
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      const qrRetry = await makeEvolutionRequest(`/instance/connect/${instanceName}`);
      if (qrRetry.success && qrRetry.data) {
        qrCode = qrRetry.data.qrcode || qrRetry.data.base64 || qrRetry.data.qr;
      }
    }
    
    if (!qrCode) {
      console.error('❌ Não foi possível obter QR Code');
      return;
    }
    
    console.log('✅ QR Code gerado com sucesso!');
    console.log('📏 Tamanho:', qrCode.length, 'caracteres');
    
    // 7. Limpar dados antigos no banco e inserir novos
    console.log('\n7. 🗄️ Atualizando banco de dados...');
    
    // Primeiro, limpar QR Code antigo
    const { error: clearError } = await supabase
      .from('whatsapp_connection')
      .update({
        qr_code: null,
        status: 'disconnected',
        phone_number: null,
        updated_at: new Date().toISOString()
      })
      .eq('instance_name', instanceName);
    
    if (clearError) {
      console.error('❌ Erro ao limpar dados antigos:', clearError);
    } else {
      console.log('✅ Dados antigos limpos');
    }
    
    // Aguardar um momento
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Inserir novo QR Code
    const { error: updateError } = await supabase
      .from('whatsapp_connection')
      .update({
        qr_code: qrCode,
        status: 'qr_ready',
        updated_at: new Date().toISOString()
      })
      .eq('instance_name', instanceName);
    
    if (updateError) {
      console.error('❌ Erro ao salvar novo QR Code:', updateError);
    } else {
      console.log('✅ Novo QR Code salvo no banco');
    }
    
    // 8. Verificar se foi salvo
    console.log('\n8. ✅ Verificando dados salvos...');
    const { data: verifyData, error: verifyError } = await supabase
      .from('whatsapp_connection')
      .select('status, qr_code, updated_at')
      .eq('instance_name', instanceName)
      .single();
    
    if (verifyError) {
      console.error('❌ Erro ao verificar:', verifyError);
    } else {
      console.log('📋 Status:', verifyData.status);
      console.log('📋 QR Code presente:', verifyData.qr_code ? 'Sim' : 'Não');
      console.log('📋 Última atualização:', verifyData.updated_at);
    }
    
    console.log('\n' + '=' .repeat(60));
    console.log('🎉 QR CODE COMPLETAMENTE NOVO GERADO!');
    console.log('');
    console.log('📱 INSTRUÇÕES PARA CONECTAR:');
    console.log('1. Abra o WhatsApp no seu celular');
    console.log('2. Vá em Configurações > Aparelhos conectados');
    console.log('3. DESCONECTE todos os dispositivos existentes');
    console.log('4. Toque em "Conectar um dispositivo"');
    console.log('5. Acesse o dashboard do sistema');
    console.log('6. O QR Code deve aparecer automaticamente');
    console.log('7. Escaneie IMEDIATAMENTE (tem apenas 20 segundos)');
    console.log('');
    console.log('⚠️ IMPORTANTE:');
    console.log('- Não demore para escanear');
    console.log('- Certifique-se que não há outros dispositivos conectados');
    console.log('- Se der erro, execute este script novamente');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

async function main() {
  console.log('🚀 Iniciando processo de QR Code completamente novo...');
  await forceFreshQR();
  console.log('\n✅ Processo concluído!');
}

// Executar o script
main().catch(console.error);