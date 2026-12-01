// Script para gerenciar instâncias existentes na Evolution API
require('dotenv').config();

async function manageExistingInstances() {
  console.log('🔧 GERENCIANDO INSTÂNCIAS EXISTENTES');
  console.log('=' .repeat(60));
  
  const EVOLUTION_API_URL = process.env.EVOLUTION_API_URL;
  const EVOLUTION_API_KEY = process.env.EVOLUTION_API_KEY;
  const TARGET_INSTANCE = 'prof_7498c2be_af39_4e8b_b087_2a08a15cbb47';
  
  if (!EVOLUTION_API_URL || !EVOLUTION_API_KEY) {
    console.log('❌ Configurações da Evolution API não encontradas');
    return;
  }
  
  try {
    // 1. Listar todas as instâncias
    console.log('\n1. 📋 Listando instâncias existentes:');
    
    const response = await fetch(`${EVOLUTION_API_URL}/instance/fetchInstances`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'apikey': EVOLUTION_API_KEY
      }
    });
    
    const responseText = await response.text();
    let instances;
    
    try {
      instances = JSON.parse(responseText);
    } catch {
      console.log('❌ Erro ao parsear resposta:', responseText);
      return;
    }
    
    if (!response.ok) {
      console.log('❌ Erro ao listar instâncias:', instances.message || response.status);
      return;
    }
    
    console.log(`   📊 Total de instâncias: ${instances.length}`);
    console.log('\n   📋 Estrutura da resposta:');
    console.log(JSON.stringify(instances, null, 2));
    
    let targetInstanceExists = false;
    let instanceNames = [];
    
    // Tentar diferentes estruturas de resposta
    instances.forEach((instance, index) => {
      let instanceName = '';
      let status = 'N/A';
      let connectionStatus = 'N/A';
      
      // Estrutura 1: instance.instance.instanceName
      if (instance.instance && instance.instance.instanceName) {
        instanceName = instance.instance.instanceName;
        status = instance.instance.status || 'N/A';
        connectionStatus = instance.instance.connectionStatus || 'N/A';
      }
      // Estrutura 2: instance.instanceName
      else if (instance.instanceName) {
        instanceName = instance.instanceName;
        status = instance.status || 'N/A';
        connectionStatus = instance.connectionStatus || 'N/A';
      }
      // Estrutura 3: string simples
      else if (typeof instance === 'string') {
        instanceName = instance;
      }
      // Estrutura 4: objeto com nome diferente
      else if (instance.name) {
        instanceName = instance.name;
        status = instance.status || 'N/A';
        connectionStatus = instance.connectionStatus || 'N/A';
      }
      
      if (instanceName) {
        instanceNames.push(instanceName);
        console.log(`\n   ${index + 1}. 📱 ${instanceName}`);
        console.log(`      Status: ${status}`);
        console.log(`      Conectado: ${connectionStatus}`);
        
        if (instanceName === TARGET_INSTANCE) {
          targetInstanceExists = true;
          console.log(`      🎯 Esta é nossa instância alvo!`);
        }
      } else {
        console.log(`\n   ${index + 1}. ❓ Estrutura desconhecida:`, instance);
      }
    });
    
    // 2. Verificar se nossa instância já existe
    if (targetInstanceExists) {
      console.log(`\n2. ✅ Nossa instância já existe! Tentando conectar...`);
      
      // Tentar obter QR Code da instância existente
      const connectResponse = await fetch(`${EVOLUTION_API_URL}/instance/connect/${TARGET_INSTANCE}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'apikey': EVOLUTION_API_KEY
        }
      });
      
      const connectText = await connectResponse.text();
      let connectData;
      
      try {
        connectData = JSON.parse(connectText);
      } catch {
        connectData = { message: connectText };
      }
      
      console.log('   📋 Resposta do connect:', JSON.stringify(connectData, null, 2));
      
      if (connectResponse.ok && connectData) {
        const qrCode = connectData.qrcode || connectData.base64 || connectData.qr || connectData.code;
        
        if (qrCode) {
          console.log(`   ✅ QR Code obtido da instância existente!`);
          console.log(`   📏 Tamanho: ${qrCode.length} caracteres`);
          
          // Atualizar banco de dados
          const { createClient } = require('@supabase/supabase-js');
          const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
          
          const { error: updateError } = await supabase
            .from('whatsapp_connection')
            .update({
              qr_code: qrCode,
              status: 'qr_ready',
              updated_at: new Date().toISOString()
            })
            .eq('instance_name', TARGET_INSTANCE);
          
          if (!updateError) {
            console.log(`   ✅ QR Code salvo no banco de dados!`);
            
            console.log(`\n🎉 SUCESSO! QR Code atualizado!`);
            console.log(`📱 Agora você pode:`);
            console.log(`   1. Acessar o dashboard do WhatsApp`);
            console.log(`   2. O QR Code deve aparecer automaticamente`);
            console.log(`   3. Escanear com o WhatsApp para conectar`);
            console.log(`\n💡 DICA: Se ainda der erro 'Não foi possível conectar':`);
            console.log(`   - Certifique-se que o WhatsApp está fechado em outros dispositivos`);
            console.log(`   - Tente escanear rapidamente (QR expira em ~20 segundos)`);
            console.log(`   - Se necessário, execute este script novamente para gerar novo QR`);
            
            return;
          } else {
            console.log(`   ❌ Erro ao salvar no banco:`, updateError);
          }
        } else {
          console.log(`   ⚠️ QR Code não disponível. Tentando reiniciar instância...`);
          
          // Tentar reiniciar a instância
          const restartResponse = await fetch(`${EVOLUTION_API_URL}/instance/restart/${TARGET_INSTANCE}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'apikey': EVOLUTION_API_KEY
            }
          });
          
          if (restartResponse.ok) {
            console.log(`   ✅ Instância reiniciada. Aguardando...`);
            await new Promise(resolve => setTimeout(resolve, 5000));
            
            // Tentar obter QR Code novamente
            const newConnectResponse = await fetch(`${EVOLUTION_API_URL}/instance/connect/${TARGET_INSTANCE}`, {
              method: 'GET',
              headers: {
                'Content-Type': 'application/json',
                'apikey': EVOLUTION_API_KEY
              }
            });
            
            const newConnectText = await newConnectResponse.text();
            let newConnectData;
            
            try {
              newConnectData = JSON.parse(newConnectText);
            } catch {
              newConnectData = { message: newConnectText };
            }
            
            const newQrCode = newConnectData.qrcode || newConnectData.base64 || newConnectData.qr || newConnectData.code;
            
            if (newQrCode) {
              console.log(`   ✅ Novo QR Code obtido após reinicialização!`);
              
              // Atualizar banco de dados
              const { createClient } = require('@supabase/supabase-js');
              const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
              
              const { error: updateError } = await supabase
                .from('whatsapp_connection')
                .update({
                  qr_code: newQrCode,
                  status: 'qr_ready',
                  updated_at: new Date().toISOString()
                })
                .eq('instance_name', TARGET_INSTANCE);
              
              if (!updateError) {
                console.log(`   ✅ Novo QR Code salvo no banco de dados!`);
                
                console.log(`\n🎉 SUCESSO! QR Code atualizado após reinicialização!`);
                console.log(`📱 Tente escanear o QR Code agora`);
                
                return;
              }
            }
          }
        }
      } else {
        console.log(`   ❌ Erro ao conectar instância:`, connectData.message || 'Erro desconhecido');
      }
    } else {
      console.log(`\n2. ❌ Nossa instância não existe.`);
      console.log(`   📋 Instâncias encontradas: ${instanceNames.join(', ')}`);
      
      // Se há menos de 4 instâncias, tentar criar
      if (instanceNames.length < 4) {
        console.log(`\n3. 🚀 Tentando criar nossa instância (${instanceNames.length}/4 slots usados)...`);
        
        const createResponse = await fetch(`${EVOLUTION_API_URL}/instance/create`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': EVOLUTION_API_KEY
          },
          body: JSON.stringify({
            instanceName: TARGET_INSTANCE,
            qrcode: true
          })
        });
        
        const createText = await createResponse.text();
        let createData;
        
        try {
          createData = JSON.parse(createText);
        } catch {
          createData = { message: createText };
        }
        
        console.log('   📋 Resposta da criação:', JSON.stringify(createData, null, 2));
        
        if (createResponse.ok) {
          console.log(`   ✅ Instância criada com sucesso!`);
          
          // Aguardar inicialização
          console.log(`   ⏳ Aguardando inicialização...`);
          await new Promise(resolve => setTimeout(resolve, 3000));
          
          // Obter QR Code
          const qrResponse = await fetch(`${EVOLUTION_API_URL}/instance/connect/${TARGET_INSTANCE}`, {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              'apikey': EVOLUTION_API_KEY
            }
          });
          
          const qrText = await qrResponse.text();
          let qrData;
          
          try {
            qrData = JSON.parse(qrText);
          } catch {
            qrData = { message: qrText };
          }
          
          const qrCode = qrData.qrcode || qrData.base64 || qrData.qr || qrData.code;
          
          if (qrCode) {
            console.log(`   ✅ QR Code obtido!`);
            
            // Atualizar banco de dados
            const { createClient } = require('@supabase/supabase-js');
            const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
            
            const { error: updateError } = await supabase
              .from('whatsapp_connection')
              .update({
                qr_code: qrCode,
                status: 'qr_ready',
                updated_at: new Date().toISOString()
              })
              .eq('instance_name', TARGET_INSTANCE);
            
            if (!updateError) {
              console.log(`   ✅ QR Code salvo no banco de dados!`);
              
              console.log(`\n🎉 SUCESSO COMPLETO!`);
              console.log(`📱 Agora você pode escanear o QR Code!`);
              
              return;
            }
          }
        } else {
          console.log(`   ❌ Erro ao criar instância:`, createData.message || 'Erro desconhecido');
        }
      } else {
        console.log(`\n3. ⚠️ Limite de instâncias atingido (4/4)`);
        console.log(`   💡 Você pode:`);
        console.log(`      1. Deletar manualmente uma instância não utilizada`);
        console.log(`      2. Usar uma Evolution API diferente`);
        console.log(`      3. Aumentar o limite de instâncias na Evolution API`);
      }
    }
    
  } catch (error) {
    console.log('❌ Erro geral:', error.message);
    console.log('📋 Stack trace:', error.stack);
  }
}

async function main() {
  console.log('🚀 Iniciando gerenciamento de instâncias...');
  await manageExistingInstances();
  console.log('\n✅ Gerenciamento concluído!');
}

// Executar o script
main().catch(console.error);