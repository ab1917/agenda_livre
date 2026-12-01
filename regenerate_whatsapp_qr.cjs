// Script para regenerar QR Code da instância WhatsApp específica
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
    console.log(`🔄 Fazendo requisição ${method} para: ${url}`);
    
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
      console.error(`❌ Erro ${response.status}:`, data);
      return { success: false, error: data.message || `Erro ${response.status}`, data };
    }
    
    console.log('✅ Resposta recebida:', data);
    return { success: true, data };
  } catch (error) {
    console.error('❌ Erro na requisição:', error);
    return { success: false, error: error.message };
  }
}

async function regenerateQRCode() {
  const instanceName = 'prof_7498c2be_af39_4e8b_b087_2a08a15cbb47';
  
  console.log('🔧 Regenerando QR Code para instância:', instanceName);
  console.log('=' .repeat(60));
  
  try {
    // 1. Verificar se a instância existe na Evolution API
    console.log('\n1. Verificando se a instância existe na Evolution API...');
    const instanceCheck = await makeEvolutionRequest(`/instance/connectionState/${instanceName}`);
    
    if (!instanceCheck.success) {
      console.log('❌ Instância não encontrada na Evolution API');
      console.log('🔧 Tentando recriar a instância...');
      
      // Tentar recriar a instância
      const createResult = await makeEvolutionRequest('/instance/create', 'POST', {
        instanceName: instanceName,
        token: 'agenda_livre_token',
        qrcode: true,
        webhook: process.env.N8N_WEBHOOK_URL || 'https://n8n.agendalivre.com.br/webhook/whatsapp'
      });
      
      if (!createResult.success) {
        console.error('❌ Falha ao recriar instância:', createResult.error);
        return;
      }
      
      console.log('✅ Instância recriada com sucesso');
    } else {
      console.log('✅ Instância encontrada na Evolution API');
      console.log('📋 Status:', instanceCheck.data);
    }
    
    // 2. Obter QR Code
    console.log('\n2. Obtendo QR Code...');
    const qrResult = await makeEvolutionRequest(`/instance/connect/${instanceName}`);
    
    if (!qrResult.success) {
      console.error('❌ Falha ao obter QR Code:', qrResult.error);
      return;
    }
    
    let qrCode = null;
    if (qrResult.data) {
      // O QR Code pode vir em diferentes formatos
      qrCode = qrResult.data.qrcode || qrResult.data.base64 || qrResult.data.qr;
      
      if (qrResult.data.instance && qrResult.data.instance.qrcode) {
        qrCode = qrResult.data.instance.qrcode;
      }
    }
    
    if (!qrCode) {
      console.log('⚠️ QR Code não retornado. Tentando método alternativo...');
      
      // Método alternativo: restart da instância
      const restartResult = await makeEvolutionRequest(`/instance/restart/${instanceName}`, 'PUT');
      
      if (restartResult.success) {
        console.log('✅ Instância reiniciada. Aguardando 3 segundos...');
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        // Tentar obter QR Code novamente
        const qrRetry = await makeEvolutionRequest(`/instance/connect/${instanceName}`);
        if (qrRetry.success && qrRetry.data) {
          qrCode = qrRetry.data.qrcode || qrRetry.data.base64 || qrRetry.data.qr;
        }
      }
    }
    
    if (!qrCode) {
      console.log('❌ Não foi possível obter QR Code');
      console.log('💡 A instância pode já estar conectada ou ter algum problema');
      
      // Verificar status da conexão
      const statusResult = await makeEvolutionRequest(`/instance/connectionState/${instanceName}`);
      if (statusResult.success) {
        console.log('📋 Status atual da instância:', statusResult.data);
        
        if (statusResult.data.instance && statusResult.data.instance.state === 'open') {
          console.log('✅ A instância já está conectada!');
          
          // Atualizar status no banco
          const { error: updateError } = await supabase
            .from('whatsapp_connection')
            .update({
              status: 'connected',
              updated_at: new Date().toISOString()
            })
            .eq('instance_name', instanceName);
          
          if (updateError) {
            console.error('❌ Erro ao atualizar status no banco:', updateError);
          } else {
            console.log('✅ Status atualizado no banco para "connected"');
          }
          
          return;
        }
      }
      
      return;
    }
    
    console.log('✅ QR Code obtido com sucesso!');
    console.log('📋 Tamanho do QR Code:', qrCode.length, 'caracteres');
    
    // 3. Atualizar no banco de dados
    console.log('\n3. Atualizando QR Code no banco de dados...');
    const { error: updateError } = await supabase
      .from('whatsapp_connection')
      .update({
        qr_code: qrCode,
        status: 'qr_ready',
        updated_at: new Date().toISOString()
      })
      .eq('instance_name', instanceName);
    
    if (updateError) {
      console.error('❌ Erro ao atualizar QR Code no banco:', updateError);
    } else {
      console.log('✅ QR Code atualizado no banco com sucesso!');
    }
    
    // 4. Verificar se foi salvo corretamente
    console.log('\n4. Verificando se o QR Code foi salvo...');
    const { data: verifyData, error: verifyError } = await supabase
      .from('whatsapp_connection')
      .select('status, qr_code, updated_at')
      .eq('instance_name', instanceName)
      .single();
    
    if (verifyError) {
      console.error('❌ Erro ao verificar dados salvos:', verifyError);
    } else {
      console.log('✅ Verificação concluída:');
      console.log('📋 Status:', verifyData.status);
      console.log('📋 QR Code presente:', verifyData.qr_code ? 'Sim' : 'Não');
      console.log('📋 Última atualização:', verifyData.updated_at);
      
      if (verifyData.qr_code) {
        console.log('\n🎉 QR Code regenerado com sucesso!');
        console.log('💡 Agora você pode:');
        console.log('   1. Acessar o dashboard do WhatsApp');
        console.log('   2. O QR Code deve aparecer automaticamente');
        console.log('   3. Escanear com o WhatsApp para conectar');
      }
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

async function main() {
  console.log('🚀 Iniciando regeneração de QR Code...');
  await regenerateQRCode();
  console.log('\n✅ Processo concluído!');
}

// Executar o script
main().catch(console.error);