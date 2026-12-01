const { createClient } = require('@supabase/supabase-js');
const fetch = require('node-fetch');

// Configurações do .env
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const evolutionUrl = process.env.VITE_EVOLUTION_API_URL;
const evolutionKey = process.env.VITE_EVOLUTION_API_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

console.log('🔧 Teste de Diagnóstico - QR Code WhatsApp');
console.log('=' .repeat(50));

async function testEvolutionAPI() {
  console.log('\n1. 🔍 Testando conectividade com Evolution API...');
  console.log(`   URL: ${evolutionUrl}`);
  console.log(`   Key: ${evolutionKey ? 'Configurada' : 'NÃO CONFIGURADA'}`);
  
  if (!evolutionKey) {
    console.log('❌ ERRO: VITE_EVOLUTION_API_KEY não está configurada no .env');
    return false;
  }
  
  try {
    // Teste de conectividade básica
    const response = await fetch(`${evolutionUrl}/manager/fetchInstances`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'apikey': evolutionKey
      }
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Evolution API está respondendo');
      console.log(`   Instâncias encontradas: ${data.length || 0}`);
      return true;
    } else {
      console.log(`❌ Evolution API retornou erro: ${response.status} - ${response.statusText}`);
      return false;
    }
  } catch (error) {
    console.log(`❌ Erro ao conectar com Evolution API: ${error.message}`);
    return false;
  }
}

async function testInstanceCreation() {
  console.log('\n2. 🔧 Testando criação de instância de teste...');
  
  const testInstanceName = `test_${Date.now()}`;
  console.log(`   Nome da instância: ${testInstanceName}`);
  
  try {
    const response = await fetch(`${evolutionUrl}/instance/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': evolutionKey
      },
      body: JSON.stringify({
        instanceName: testInstanceName,
        token: testInstanceName,
        qrcode: true,
        webhook: `${process.env.VITE_N8N_WEBHOOK_URL || 'https://n8n.ab7digital.com.br/webhook/'}whatsapp-connection`,
        webhookByEvents: true,
        events: ['connection.update', 'messages.upsert', 'qr']
      })
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Instância criada com sucesso');
      console.log(`   Dados: ${JSON.stringify(data, null, 2)}`);
      return testInstanceName;
    } else {
      const errorText = await response.text();
      console.log(`❌ Erro ao criar instância: ${response.status} - ${errorText}`);
      return null;
    }
  } catch (error) {
    console.log(`❌ Erro na criação da instância: ${error.message}`);
    return null;
  }
}

async function testQRCodeGeneration(instanceName) {
  console.log('\n3. 📱 Testando geração de QR Code...');
  
  if (!instanceName) {
    console.log('❌ Nenhuma instância disponível para teste');
    return;
  }
  
  // Aguardar um momento para a instância inicializar
  console.log('   ⏳ Aguardando 3 segundos para inicialização...');
  await new Promise(resolve => setTimeout(resolve, 3000));
  
  // Testar diferentes endpoints de QR code
  const endpoints = [
    `/instance/connect/${instanceName}`,
    `/instance/qrcode/${instanceName}`,
    `/instance/status/${instanceName}`
  ];
  
  for (const endpoint of endpoints) {
    console.log(`\n   🔄 Testando endpoint: ${endpoint}`);
    
    try {
      const response = await fetch(`${evolutionUrl}${endpoint}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'apikey': evolutionKey
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log(`   ✅ Endpoint respondeu com sucesso`);
        console.log(`   📄 Dados recebidos:`);
        
        // Verificar se contém QR code
        if (data.qrcode || data.base64 || data.qr) {
          console.log(`   📱 QR Code encontrado! Tipo: ${data.qrcode ? 'qrcode' : data.base64 ? 'base64' : 'qr'}`);
          const qrData = data.qrcode || data.base64 || data.qr;
          console.log(`   📏 Tamanho do QR: ${qrData.length} caracteres`);
          console.log(`   🔍 Início do QR: ${qrData.substring(0, 50)}...`);
        } else {
          console.log(`   ⚠️ Resposta não contém QR code`);
          console.log(`   📄 Estrutura da resposta: ${JSON.stringify(Object.keys(data), null, 2)}`);
        }
        
        console.log(`   📋 Resposta completa: ${JSON.stringify(data, null, 2)}`);
        break; // Se um endpoint funcionou, não precisa testar os outros
      } else {
        const errorText = await response.text();
        console.log(`   ❌ Endpoint falhou: ${response.status} - ${errorText}`);
      }
    } catch (error) {
      console.log(`   ❌ Erro no endpoint: ${error.message}`);
    }
  }
}

async function testSupabaseConnection() {
  console.log('\n4. 🗄️ Testando conexão com Supabase...');
  
  try {
    const { data, error } = await supabase
      .from('whatsapp_connection')
      .select('*')
      .limit(1);
    
    if (error) {
      console.log(`❌ Erro no Supabase: ${error.message}`);
      return false;
    } else {
      console.log('✅ Supabase está respondendo');
      console.log(`   Registros na tabela whatsapp_connection: ${data.length}`);
      return true;
    }
  } catch (error) {
    console.log(`❌ Erro ao conectar com Supabase: ${error.message}`);
    return false;
  }
}

async function cleanupTestInstance(instanceName) {
  if (!instanceName) return;
  
  console.log('\n5. 🧹 Limpando instância de teste...');
  
  try {
    const response = await fetch(`${evolutionUrl}/instance/delete/${instanceName}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'apikey': evolutionKey
      }
    });
    
    if (response.ok) {
      console.log('✅ Instância de teste removida com sucesso');
    } else {
      console.log(`⚠️ Não foi possível remover a instância de teste: ${response.status}`);
    }
  } catch (error) {
    console.log(`⚠️ Erro ao remover instância de teste: ${error.message}`);
  }
}

async function runDiagnostic() {
  console.log('🚀 Iniciando diagnóstico completo...\n');
  
  // Teste 1: Evolution API
  const evolutionOk = await testEvolutionAPI();
  
  // Teste 2: Supabase
  const supabaseOk = await testSupabaseConnection();
  
  let testInstanceName = null;
  
  if (evolutionOk) {
    // Teste 3: Criação de instância
    testInstanceName = await testInstanceCreation();
    
    // Teste 4: Geração de QR Code
    await testQRCodeGeneration(testInstanceName);
    
    // Limpeza
    await cleanupTestInstance(testInstanceName);
  }
  
  // Resumo final
  console.log('\n' + '=' .repeat(50));
  console.log('📊 RESUMO DO DIAGNÓSTICO');
  console.log('=' .repeat(50));
  console.log(`Evolution API: ${evolutionOk ? '✅ OK' : '❌ FALHA'}`);
  console.log(`Supabase: ${supabaseOk ? '✅ OK' : '❌ FALHA'}`);
  console.log(`Criação de Instância: ${testInstanceName ? '✅ OK' : '❌ FALHA'}`);
  
  if (!evolutionOk) {
    console.log('\n🔧 AÇÕES RECOMENDADAS:');
    console.log('1. Verificar se a Evolution API está rodando');
    console.log('2. Verificar a configuração VITE_EVOLUTION_API_KEY no .env');
    console.log('3. Verificar a URL da Evolution API no .env');
    console.log('4. Verificar conectividade de rede');
  }
  
  if (!supabaseOk) {
    console.log('\n🔧 AÇÕES RECOMENDADAS PARA SUPABASE:');
    console.log('1. Verificar as configurações do Supabase no .env');
    console.log('2. Verificar se a tabela whatsapp_connection existe');
  }
}

// Executar diagnóstico
runDiagnostic().catch(console.error);