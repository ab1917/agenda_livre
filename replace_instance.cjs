// Script para substituir uma instância problemática pela nossa
require('dotenv').config();

async function replaceInstance() {
  console.log('🔄 SUBSTITUINDO INSTÂNCIA PROBLEMÁTICA');
  console.log('=' .repeat(60));
  
  const EVOLUTION_API_URL = process.env.EVOLUTION_API_URL;
  const EVOLUTION_API_KEY = process.env.EVOLUTION_API_KEY;
  const TARGET_INSTANCE = 'prof_7498c2be_af39_4e8b_b087_2a08a15cbb47';
  
  if (!EVOLUTION_API_URL || !EVOLUTION_API_KEY) {
    console.log('❌ Configurações da Evolution API não encontradas');
    return;
  }
  
  try {
    // 1. Listar instâncias atuais
    console.log('\n1. 📋 Verificando instâncias atuais:');
    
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
    
    // Encontrar instâncias problemáticas (connecting)
    const problematicInstances = instances.filter(instance => 
      instance.connectionStatus === 'connecting' || 
      instance.connectionStatus === 'close' ||
      instance.connectionStatus === 'disconnected'
    );
    
    console.log(`\n   🔍 Instâncias problemáticas encontradas: ${problematicInstances.length}`);
    
    problematicInstances.forEach((instance, index) => {
      const instanceName = instance.name || instance.instanceName;
      console.log(`   ${index + 1}. ${instanceName} (${instance.connectionStatus})`);
    });
    
    if (problematicInstances.length === 0) {
      console.log('   ⚠️ Nenhuma instância problemática encontrada');
      console.log('   💡 Todas as instâncias parecem estar funcionando');
      return;
    }
    
    // Escolher a primeira instância problemática para deletar
    const instanceToDelete = problematicInstances[0];
    const instanceNameToDelete = instanceToDelete.name || instanceToDelete.instanceName;
    console.log(`\n2. 🗑️ Deletando instância problemática: ${instanceNameToDelete}`);
    
    const deleteResponse = await fetch(`${EVOLUTION_API_URL}/instance/delete/${instanceNameToDelete}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'apikey': EVOLUTION_API_KEY
      }
    });
    
    const deleteText = await deleteResponse.text();
    let deleteData;
    
    try {
      deleteData = JSON.parse(deleteText);
    } catch {
      deleteData = { message: deleteText };
    }
    
    if (deleteResponse.ok) {
      console.log(`   ✅ Instância ${instanceNameToDelete} deletada com sucesso!`);
      
      // Aguardar um pouco para a API processar
      console.log(`   ⏳ Aguardando processamento...`);
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // 3. Criar nossa instância
      console.log(`\n3. 🚀 Criando nossa instância: ${TARGET_INSTANCE}`);
      
      const createResponse = await fetch(`${EVOLUTION_API_URL}/instance/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': EVOLUTION_API_KEY
        },
        body: JSON.stringify({
          instanceName: TARGET_INSTANCE,
          qrcode: true,
          integration: 'WHATSAPP-BAILEYS'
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
        await new Promise(resolve => setTimeout(resolve, 5000));
        
        // 4. Obter QR Code
        console.log(`\n4. 📱 Obtendo QR Code...`);
        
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
        
        console.log('   📋 Resposta do QR:', JSON.stringify(qrData, null, 2));
        
        const qrCode = qrData.qrcode || qrData.base64 || qrData.qr || qrData.code;
        
        if (qrCode) {
          console.log(`   ✅ QR Code obtido com sucesso!`);
          console.log(`   📏 Tamanho: ${qrCode.length} caracteres`);
          
          // 5. Atualizar banco de dados
          console.log(`\n5. 💾 Salvando no banco de dados...`);
          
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
            console.log(`📱 Sua instância WhatsApp foi criada e está pronta!`);
            console.log(`\n📋 Próximos passos:`);
            console.log(`   1. Acesse o dashboard do WhatsApp no sistema`);
            console.log(`   2. O QR Code deve aparecer automaticamente`);
            console.log(`   3. Abra o WhatsApp no seu celular`);
            console.log(`   4. Vá em Configurações > Aparelhos conectados`);
            console.log(`   5. Toque em 'Conectar um aparelho'`);
            console.log(`   6. Escaneie o QR Code rapidamente`);
            
            console.log(`\n💡 DICAS IMPORTANTES:`);
            console.log(`   - O QR Code expira em ~20 segundos`);
            console.log(`   - Certifique-se que o WhatsApp não está aberto em outros dispositivos`);
            console.log(`   - Se der erro, execute este script novamente`);
            console.log(`   - O WhatsApp deve estar na versão mais recente`);
            
            return;
          } else {
            console.log(`   ❌ Erro ao salvar no banco:`, updateError);
          }
        } else {
          console.log(`   ⚠️ QR Code não foi retornado`);
          console.log(`   💡 Tentando novamente em alguns segundos...`);
          
          // Tentar novamente após mais tempo
          await new Promise(resolve => setTimeout(resolve, 5000));
          
          const retryQrResponse = await fetch(`${EVOLUTION_API_URL}/instance/connect/${TARGET_INSTANCE}`, {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              'apikey': EVOLUTION_API_KEY
            }
          });
          
          const retryQrText = await retryQrResponse.text();
          let retryQrData;
          
          try {
            retryQrData = JSON.parse(retryQrText);
          } catch {
            retryQrData = { message: retryQrText };
          }
          
          const retryQrCode = retryQrData.qrcode || retryQrData.base64 || retryQrData.qr || retryQrData.code;
          
          if (retryQrCode) {
            console.log(`   ✅ QR Code obtido na segunda tentativa!`);
            
            const { createClient } = require('@supabase/supabase-js');
            const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
            
            const { error: updateError } = await supabase
              .from('whatsapp_connection')
              .update({
                qr_code: retryQrCode,
                status: 'qr_ready',
                updated_at: new Date().toISOString()
              })
              .eq('instance_name', TARGET_INSTANCE);
            
            if (!updateError) {
              console.log(`   ✅ QR Code salvo no banco de dados!`);
              console.log(`\n🎉 SUCESSO! Agora você pode escanear o QR Code!`);
              return;
            }
          } else {
            console.log(`   ❌ QR Code ainda não disponível`);
            console.log(`   💡 A instância foi criada, mas pode precisar de mais tempo`);
            console.log(`   🔄 Tente acessar o dashboard e clicar em 'Atualizar QR Code'`);
          }
        }
      } else {
        console.log(`   ❌ Erro ao criar instância:`, createData.message || 'Erro desconhecido');
        
        // Se falhou, tentar com configurações mínimas
        console.log(`\n   🔄 Tentando com configurações mínimas...`);
        
        const minimalCreateResponse = await fetch(`${EVOLUTION_API_URL}/instance/create`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': EVOLUTION_API_KEY
          },
          body: JSON.stringify({
            instanceName: TARGET_INSTANCE
          })
        });
        
        const minimalCreateText = await minimalCreateResponse.text();
        let minimalCreateData;
        
        try {
          minimalCreateData = JSON.parse(minimalCreateText);
        } catch {
          minimalCreateData = { message: minimalCreateText };
        }
        
        if (minimalCreateResponse.ok) {
          console.log(`   ✅ Instância criada com configurações mínimas!`);
          console.log(`   💡 Agora tente acessar o dashboard e gerar o QR Code manualmente`);
        } else {
          console.log(`   ❌ Falha mesmo com configurações mínimas:`, minimalCreateData.message);
        }
      }
    } else {
      console.log(`   ❌ Erro ao deletar instância:`, deleteData.message || 'Erro desconhecido');
      console.log(`   💡 Talvez a instância não possa ser deletada ou já esteja em uso`);
    }
    
  } catch (error) {
    console.log('❌ Erro geral:', error.message);
    console.log('📋 Stack trace:', error.stack);
  }
}

async function main() {
  console.log('🚀 Iniciando substituição de instância...');
  await replaceInstance();
  console.log('\n✅ Processo concluído!');
}

// Executar o script
main().catch(console.error);