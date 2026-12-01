// Script para testar e diagnosticar configuração da Evolution API
require('dotenv').config();
const fs = require('fs');

// Função para ler variáveis de diferentes arquivos .env
function loadEnvFile(filename) {
  try {
    const content = fs.readFileSync(filename, 'utf8');
    const vars = {};
    
    content.split('\n').forEach(line => {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
        const [key, ...valueParts] = trimmed.split('=');
        const value = valueParts.join('=').replace(/^["']|["']$/g, '');
        vars[key] = value;
      }
    });
    
    return vars;
  } catch (error) {
    return null;
  }
}

async function testEvolutionConfig() {
  console.log('🔧 TESTANDO CONFIGURAÇÃO DA EVOLUTION API');
  console.log('=' .repeat(60));
  
  // 1. Verificar variáveis de ambiente atuais
  console.log('\n1. 📋 Variáveis de ambiente atuais:');
  console.log('   EVOLUTION_API_URL:', process.env.EVOLUTION_API_URL || 'Não definida');
  console.log('   EVOLUTION_API_KEY:', process.env.EVOLUTION_API_KEY ? 'Definida' : 'Não definida');
  console.log('   N8N_WEBHOOK_URL:', process.env.N8N_WEBHOOK_URL || 'Não definida');
  
  // 2. Verificar arquivos .env disponíveis
  console.log('\n2. 🗂️ Verificando arquivos .env disponíveis:');
  const envFiles = ['.env', '.env.local', '.env.evolution', '.env.production', '.env.development'];
  
  const allConfigs = {};
  
  envFiles.forEach(filename => {
    const config = loadEnvFile(filename);
    if (config) {
      console.log(`   ✅ ${filename} encontrado`);
      allConfigs[filename] = config;
      
      if (config.EVOLUTION_API_URL) {
        console.log(`      EVOLUTION_API_URL: ${config.EVOLUTION_API_URL}`);
      }
      if (config.EVOLUTION_API_KEY) {
        console.log(`      EVOLUTION_API_KEY: ${config.EVOLUTION_API_KEY ? 'Definida' : 'Não definida'}`);
      }
    } else {
      console.log(`   ❌ ${filename} não encontrado`);
    }
  });
  
  // 3. Testar diferentes configurações
  console.log('\n3. 🧪 Testando diferentes configurações:');
  
  const testConfigs = [
    {
      name: 'Configuração atual',
      url: process.env.EVOLUTION_API_URL,
      key: process.env.EVOLUTION_API_KEY
    }
  ];
  
  // Adicionar configurações dos arquivos .env
  Object.entries(allConfigs).forEach(([filename, config]) => {
    if (config.EVOLUTION_API_URL && config.EVOLUTION_API_KEY) {
      testConfigs.push({
        name: `Configuração de ${filename}`,
        url: config.EVOLUTION_API_URL,
        key: config.EVOLUTION_API_KEY
      });
    }
  });
  
  for (const config of testConfigs) {
    if (!config.url || !config.key) {
      console.log(`   ⚠️ ${config.name}: URL ou Key não definidas`);
      continue;
    }
    
    console.log(`\n   🔍 Testando ${config.name}:`);
    console.log(`      URL: ${config.url}`);
    console.log(`      Key: ${config.key.substring(0, 10)}...`);
    
    try {
      // Testar conectividade básica
      const response = await fetch(`${config.url}/instance/fetchInstances`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'apikey': config.key
        }
      });
      
      const responseText = await response.text();
      let data;
      
      try {
        data = JSON.parse(responseText);
      } catch {
        data = { message: responseText };
      }
      
      if (response.ok) {
        console.log(`      ✅ Conectividade OK`);
        console.log(`      📊 Instâncias encontradas: ${Array.isArray(data) ? data.length : 'N/A'}`);
        
        // Testar criação de instância de teste
        const testInstanceName = `test_${Date.now()}`;
        
        const createResponse = await fetch(`${config.url}/instance/create`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': config.key
          },
          body: JSON.stringify({
            instanceName: testInstanceName,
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
        
        if (createResponse.ok) {
          console.log(`      ✅ Criação de instância OK`);
          
          // Limpar instância de teste
          await fetch(`${config.url}/instance/delete/${testInstanceName}`, {
            method: 'DELETE',
            headers: {
              'Content-Type': 'application/json',
              'apikey': config.key
            }
          });
          
          console.log(`      🧹 Instância de teste removida`);
          
          // Esta configuração funciona!
          console.log(`\n🎉 CONFIGURAÇÃO FUNCIONAL ENCONTRADA!`);
          console.log(`   Arquivo: ${config.name}`);
          console.log(`   URL: ${config.url}`);
          
          // Tentar criar nossa instância real
          console.log(`\n4. 🚀 Tentando criar instância real com configuração funcional...`);
          
          const realInstanceName = 'prof_7498c2be_af39_4e8b_b087_2a08a15cbb47';
          
          const realCreateResponse = await fetch(`${config.url}/instance/create`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'apikey': config.key
            },
            body: JSON.stringify({
              instanceName: realInstanceName,
              qrcode: true
            })
          });
          
          const realCreateText = await realCreateResponse.text();
          let realCreateData;
          
          try {
            realCreateData = JSON.parse(realCreateText);
          } catch {
            realCreateData = { message: realCreateText };
          }
          
          if (realCreateResponse.ok) {
            console.log(`   ✅ Instância real criada com sucesso!`);
            
            // Aguardar inicialização
            console.log(`   ⏳ Aguardando inicialização...`);
            await new Promise(resolve => setTimeout(resolve, 3000));
            
            // Obter QR Code
            const qrResponse = await fetch(`${config.url}/instance/connect/${realInstanceName}`, {
              method: 'GET',
              headers: {
                'Content-Type': 'application/json',
                'apikey': config.key
              }
            });
            
            const qrText = await qrResponse.text();
            let qrData;
            
            try {
              qrData = JSON.parse(qrText);
            } catch {
              qrData = { message: qrText };
            }
            
            if (qrResponse.ok && qrData) {
              const qrCode = qrData.qrcode || qrData.base64 || qrData.qr;
              
              if (qrCode) {
                console.log(`   ✅ QR Code obtido com sucesso!`);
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
                  .eq('instance_name', realInstanceName);
                
                if (!updateError) {
                  console.log(`   ✅ QR Code salvo no banco de dados!`);
                  
                  console.log(`\n🎉 SUCESSO COMPLETO!`);
                  console.log(`📱 Agora você pode:`);
                  console.log(`   1. Acessar o dashboard do WhatsApp`);
                  console.log(`   2. O QR Code deve aparecer automaticamente`);
                  console.log(`   3. Escanear com o WhatsApp para conectar`);
                  
                  return;
                } else {
                  console.log(`   ❌ Erro ao salvar no banco:`, updateError);
                }
              } else {
                console.log(`   ⚠️ QR Code não retornado`);
              }
            } else {
              console.log(`   ❌ Erro ao obter QR Code:`, qrData.message || 'Erro desconhecido');
            }
          } else {
            console.log(`   ❌ Erro ao criar instância real:`, realCreateData.message || 'Erro desconhecido');
          }
          
          break;
        } else {
          console.log(`      ❌ Criação de instância falhou: ${createData.message || createResponse.status}`);
        }
      } else {
        console.log(`      ❌ Conectividade falhou: ${data.message || response.status}`);
      }
    } catch (error) {
      console.log(`      ❌ Erro de rede: ${error.message}`);
    }
  }
  
  console.log(`\n💡 DIAGNÓSTICO FINAL:`);
  console.log(`   - Verifique se a Evolution API está rodando`);
  console.log(`   - Verifique se a API Key está correta`);
  console.log(`   - Verifique se há limitações de instâncias`);
  console.log(`   - Considere usar uma Evolution API diferente`);
}

async function main() {
  console.log('🚀 Iniciando teste de configuração da Evolution API...');
  await testEvolutionConfig();
  console.log('\n✅ Teste concluído!');
}

// Executar o script
main().catch(console.error);