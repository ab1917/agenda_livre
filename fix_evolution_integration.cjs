// Script para corrigir configuração da Evolution API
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
      console.log('📤 Body:', JSON.stringify(body, null, 2));
    }
    
    const response = await fetch(url, options);
    const responseText = await response.text();
    
    let data;
    try {
      data = JSON.parse(responseText);
    } catch {
      data = { message: responseText };
    }
    
    console.log(`📥 Response ${response.status}:`, JSON.stringify(data, null, 2));
    
    if (!response.ok) {
      return { success: false, error: data.message || `Erro ${response.status}`, data };
    }
    
    return { success: true, data };
  } catch (error) {
    console.error('❌ Erro na requisição:', error.message);
    return { success: false, error: error.message };
  }
}

async function fixEvolutionIntegration() {
  const instanceName = 'prof_7498c2be_af39_4e8b_b087_2a08a15cbb47';
  
  console.log('🔧 CORRIGINDO CONFIGURAÇÃO DA EVOLUTION API');
  console.log('📱 Instância:', instanceName);
  console.log('=' .repeat(60));
  
  try {
    // 1. Verificar configurações da API
    console.log('\n1. 🔍 Verificando configurações da Evolution API...');
    console.log('📋 URL:', evolutionUrl);
    console.log('📋 API Key:', evolutionKey ? 'Configurada' : 'Não configurada');
    
    // 2. Testar conectividade básica
    console.log('\n2. 🌐 Testando conectividade básica...');
    const healthResult = await makeEvolutionRequest('/instance/fetchInstances');
    
    if (!healthResult.success) {
      console.error('❌ Falha na conectividade básica:', healthResult.error);
      return;
    }
    
    console.log('✅ Conectividade OK');
    
    // 3. Verificar instâncias existentes
    console.log('\n3. 📋 Verificando instâncias existentes...');
    if (healthResult.data && Array.isArray(healthResult.data)) {
      console.log(`📊 Total de instâncias: ${healthResult.data.length}`);
      
      const ourInstance = healthResult.data.find(inst => 
        inst.instance && inst.instance.instanceName === instanceName
      );
      
      if (ourInstance) {
        console.log('✅ Nossa instância encontrada:');
        console.log('📋 Estado:', ourInstance.instance.state);
        console.log('📋 Owner:', ourInstance.instance.owner || 'Não definido');
        
        if (ourInstance.instance.state === 'open') {
          console.log('\n🎉 A instância já está conectada!');
          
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
            console.log('✅ Status atualizado no banco');
          }
          
          return;
        }
      } else {
        console.log('⚠️ Nossa instância não encontrada na lista');
      }
    }
    
    // 4. Tentar criar com configuração simplificada
    console.log('\n4. 🆕 Tentando criar instância com configuração simplificada...');
    
    const simpleConfig = {
      instanceName: instanceName,
      qrcode: true
    };
    
    const createResult = await makeEvolutionRequest('/instance/create', 'POST', simpleConfig);
    
    if (!createResult.success) {
      console.log('❌ Configuração simplificada falhou');
      
      // 5. Tentar com configuração mínima
      console.log('\n5. 🔧 Tentando configuração mínima...');
      
      const minimalConfig = {
        instanceName: instanceName
      };
      
      const minimalResult = await makeEvolutionRequest('/instance/create', 'POST', minimalConfig);
      
      if (!minimalResult.success) {
        console.log('❌ Configuração mínima também falhou');
        
        // 6. Verificar se a instância já existe mas com problema
        console.log('\n6. 🔍 Verificando se instância existe com problema...');
        
        const statusResult = await makeEvolutionRequest(`/instance/connectionState/${instanceName}`);
        
        if (statusResult.success) {
          console.log('✅ Instância existe, tentando conectar...');
          
          const connectResult = await makeEvolutionRequest(`/instance/connect/${instanceName}`);
          
          if (connectResult.success) {
            const qrCode = connectResult.data.qrcode || connectResult.data.base64 || connectResult.data.qr;
            
            if (qrCode) {
              console.log('✅ QR Code obtido da instância existente');
              
              // Atualizar banco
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
        } else {
          console.log('❌ Instância não existe e não pode ser criada');
          console.log('\n💡 POSSÍVEIS SOLUÇÕES:');
          console.log('1. Verificar se a Evolution API está funcionando corretamente');
          console.log('2. Verificar se a API Key está correta');
          console.log('3. Verificar se há limitações de instâncias');
          console.log('4. Tentar com um nome de instância diferente');
          
          // Tentar com nome alternativo
          console.log('\n7. 🔄 Tentando com nome alternativo...');
          const altInstanceName = `prof_${Date.now()}`;
          
          const altResult = await makeEvolutionRequest('/instance/create', 'POST', {
            instanceName: altInstanceName,
            qrcode: true
          });
          
          if (altResult.success) {
            console.log('✅ Instância alternativa criada:', altInstanceName);
            console.log('💡 Considere usar este nome de instância no sistema');
            
            // Tentar obter QR Code
            const altConnectResult = await makeEvolutionRequest(`/instance/connect/${altInstanceName}`);
            
            if (altConnectResult.success) {
              const qrCode = altConnectResult.data.qrcode || altConnectResult.data.base64 || altConnectResult.data.qr;
              
              if (qrCode) {
                console.log('✅ QR Code obtido da instância alternativa');
                console.log('📏 Tamanho:', qrCode.length, 'caracteres');
                
                // Criar novo registro no banco
                const { error: insertError } = await supabase
                  .from('whatsapp_connection')
                  .insert({
                    instance_name: altInstanceName,
                    professional_id: '7498c2be-af39-4e8b-b087-2a08a15cbb47',
                    qr_code: qrCode,
                    status: 'qr_ready',
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                  });
                
                if (!insertError) {
                  console.log('✅ Nova instância salva no banco');
                  console.log('\n🎯 PRÓXIMOS PASSOS:');
                  console.log('1. Acesse o dashboard do WhatsApp');
                  console.log('2. A nova instância deve aparecer');
                  console.log('3. Escaneie o QR Code para conectar');
                }
              }
            }
          }
        }
      } else {
        console.log('✅ Instância criada com configuração mínima');
        
        // Tentar obter QR Code
        const connectResult = await makeEvolutionRequest(`/instance/connect/${instanceName}`);
        
        if (connectResult.success) {
          const qrCode = connectResult.data.qrcode || connectResult.data.base64 || connectResult.data.qr;
          
          if (qrCode) {
            console.log('✅ QR Code obtido');
            
            // Atualizar banco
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
      console.log('✅ Instância criada com configuração simplificada');
      
      // Aguardar inicialização
      console.log('⏳ Aguardando inicialização...');
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Tentar obter QR Code
      const connectResult = await makeEvolutionRequest(`/instance/connect/${instanceName}`);
      
      if (connectResult.success) {
        const qrCode = connectResult.data.qrcode || connectResult.data.base64 || connectResult.data.qr;
        
        if (qrCode) {
          console.log('✅ QR Code obtido');
          
          // Atualizar banco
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
    
    console.log('\n' + '=' .repeat(60));
    console.log('✅ PROCESSO DE CORREÇÃO CONCLUÍDO');
    console.log('');
    console.log('📱 PRÓXIMOS PASSOS:');
    console.log('1. Acesse o dashboard do WhatsApp');
    console.log('2. Verifique se o QR Code aparece');
    console.log('3. Se aparecer, escaneie rapidamente');
    console.log('4. Se não aparecer, clique em "Atualizar QR Code"');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

async function main() {
  console.log('🚀 Iniciando correção da integração Evolution API...');
  await fixEvolutionIntegration();
  console.log('\n✅ Correção concluída!');
}

// Executar o script
main().catch(console.error);