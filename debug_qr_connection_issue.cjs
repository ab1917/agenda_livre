// Script para diagnosticar problema de conexão do QR Code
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
    
    console.log('✅ Resposta recebida:', JSON.stringify(data, null, 2));
    return { success: true, data };
  } catch (error) {
    console.error('❌ Erro na requisição:', error);
    return { success: false, error: error.message };
  }
}

async function debugQRConnectionIssue() {
  const instanceName = 'prof_7498c2be_af39_4e8b_b087_2a08a15cbb47';
  
  console.log('🔧 Diagnosticando problema de conexão do QR Code...');
  console.log('📱 Instância:', instanceName);
  console.log('=' .repeat(60));
  
  try {
    // 1. Verificar status atual da instância no banco
    console.log('\n1. Verificando status no banco de dados...');
    const { data: dbData, error: dbError } = await supabase
      .from('whatsapp_connection')
      .select('*')
      .eq('instance_name', instanceName)
      .single();
    
    if (dbError) {
      console.error('❌ Erro ao consultar banco:', dbError);
      return;
    }
    
    console.log('📋 Dados no banco:');
    console.log('   Status:', dbData.status);
    console.log('   QR Code presente:', dbData.qr_code ? 'Sim' : 'Não');
    console.log('   Última atualização:', dbData.updated_at);
    console.log('   Phone Number:', dbData.phone_number || 'Não definido');
    
    // 2. Verificar status na Evolution API
    console.log('\n2. Verificando status na Evolution API...');
    const statusResult = await makeEvolutionRequest(`/instance/connectionState/${instanceName}`);
    
    if (!statusResult.success) {
      console.log('❌ Instância não encontrada na Evolution API');
      console.log('🔧 Tentando recriar a instância...');
      
      // Recriar instância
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
      
      console.log('✅ Instância recriada');
    } else {
      console.log('✅ Instância encontrada na Evolution API');
      console.log('📋 Status detalhado:', JSON.stringify(statusResult.data, null, 2));
      
      // Verificar se já está conectada
      if (statusResult.data.instance && statusResult.data.instance.state === 'open') {
        console.log('\n⚠️ A instância já está conectada!');
        console.log('💡 Possíveis causas do erro "Não foi possível conectar":');
        console.log('   1. O WhatsApp já está conectado em outro dispositivo');
        console.log('   2. O QR Code expirou');
        console.log('   3. Problema de sincronização entre banco e Evolution API');
        
        // Atualizar status no banco
        const { error: updateError } = await supabase
          .from('whatsapp_connection')
          .update({
            status: 'connected',
            updated_at: new Date().toISOString()
          })
          .eq('instance_name', instanceName);
        
        if (!updateError) {
          console.log('✅ Status atualizado no banco para "connected"');
        }
        
        return;
      }
    }
    
    // 3. Verificar se há sessão ativa
    console.log('\n3. Verificando sessão ativa...');
    const sessionResult = await makeEvolutionRequest(`/instance/fetchInstances`);
    
    if (sessionResult.success && sessionResult.data) {
      const instances = Array.isArray(sessionResult.data) ? sessionResult.data : [sessionResult.data];
      const ourInstance = instances.find(inst => inst.instance && inst.instance.instanceName === instanceName);
      
      if (ourInstance) {
        console.log('📋 Sessão encontrada:', JSON.stringify(ourInstance, null, 2));
        
        if (ourInstance.instance.state === 'open') {
          console.log('⚠️ Instância já conectada, mas banco desatualizado');
          
          // Atualizar banco
          const { error: updateError } = await supabase
            .from('whatsapp_connection')
            .update({
              status: 'connected',
              phone_number: ourInstance.instance.owner || null,
              updated_at: new Date().toISOString()
            })
            .eq('instance_name', instanceName);
          
          if (!updateError) {
            console.log('✅ Banco atualizado com status conectado');
          }
          
          return;
        }
      }
    }
    
    // 4. Tentar desconectar e reconectar
    console.log('\n4. Tentando reset da conexão...');
    
    // Logout da instância
    const logoutResult = await makeEvolutionRequest(`/instance/logout/${instanceName}`, 'DELETE');
    if (logoutResult.success) {
      console.log('✅ Logout realizado');
    }
    
    // Aguardar um pouco
    console.log('⏳ Aguardando 3 segundos...');
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Tentar conectar novamente
    console.log('\n5. Gerando novo QR Code...');
    const newQRResult = await makeEvolutionRequest(`/instance/connect/${instanceName}`);
    
    if (!newQRResult.success) {
      console.error('❌ Falha ao gerar novo QR Code:', newQRResult.error);
      
      // Tentar restart da instância
      console.log('🔄 Tentando restart da instância...');
      const restartResult = await makeEvolutionRequest(`/instance/restart/${instanceName}`, 'PUT');
      
      if (restartResult.success) {
        console.log('✅ Instância reiniciada');
        
        // Aguardar e tentar novamente
        await new Promise(resolve => setTimeout(resolve, 5000));
        const retryQR = await makeEvolutionRequest(`/instance/connect/${instanceName}`);
        
        if (retryQR.success && retryQR.data) {
          const qrCode = retryQR.data.qrcode || retryQR.data.base64 || retryQR.data.qr;
          if (qrCode) {
            console.log('✅ Novo QR Code gerado após restart');
            
            // Atualizar no banco
            const { error: updateError } = await supabase
              .from('whatsapp_connection')
              .update({
                qr_code: qrCode,
                status: 'qr_ready',
                updated_at: new Date().toISOString()
              })
              .eq('instance_name', instanceName);
            
            if (!updateError) {
              console.log('✅ QR Code atualizado no banco');
            }
          }
        }
      }
    } else {
      const qrCode = newQRResult.data.qrcode || newQRResult.data.base64 || newQRResult.data.qr;
      
      if (qrCode) {
        console.log('✅ Novo QR Code gerado com sucesso');
        
        // Atualizar no banco
        const { error: updateError } = await supabase
          .from('whatsapp_connection')
          .update({
            qr_code: qrCode,
            status: 'qr_ready',
            updated_at: new Date().toISOString()
          })
          .eq('instance_name', instanceName);
        
        if (!updateError) {
          console.log('✅ QR Code atualizado no banco');
        }
      }
    }
    
    console.log('\n' + '=' .repeat(60));
    console.log('🎯 SOLUÇÕES PARA "Não foi possível conectar o dispositivo":');
    console.log('');
    console.log('1. 📱 VERIFIQUE SE O WHATSAPP ESTÁ DESCONECTADO:');
    console.log('   - Abra o WhatsApp no celular');
    console.log('   - Vá em Configurações > Aparelhos conectados');
    console.log('   - Desconecte todos os dispositivos');
    console.log('');
    console.log('2. 🔄 GERE UM NOVO QR CODE:');
    console.log('   - Clique em "Atualizar QR Code" no dashboard');
    console.log('   - Aguarde o novo QR Code aparecer');
    console.log('   - Escaneie rapidamente (QR Code expira em 20 segundos)');
    console.log('');
    console.log('3. ⏰ TIMING É IMPORTANTE:');
    console.log('   - Tenha o WhatsApp aberto e pronto para escanear');
    console.log('   - Escaneie imediatamente quando o QR Code aparecer');
    console.log('   - Não demore mais que 15 segundos');
    console.log('');
    console.log('4. 🔧 SE AINDA NÃO FUNCIONAR:');
    console.log('   - Delete a instância completamente');
    console.log('   - Crie uma nova instância');
    console.log('   - Tente com outro número de WhatsApp');
    console.log('');
    console.log('5. 📞 LIMITAÇÕES DO WHATSAPP:');
    console.log('   - Apenas 4 dispositivos podem estar conectados');
    console.log('   - WhatsApp Business tem regras diferentes');
    console.log('   - Alguns números podem ter restrições');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

async function main() {
  console.log('🚀 Iniciando diagnóstico do problema de conexão...');
  await debugQRConnectionIssue();
  console.log('\n✅ Diagnóstico concluído!');
}

// Executar o script
main().catch(console.error);