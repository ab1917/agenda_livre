#!/usr/bin/env node

/**
 * Script de teste para verificar as correções do WhatsApp
 * Testa a sincronização entre Supabase e Evolution API
 */

const { createClient } = require('@supabase/supabase-js');
const axios = require('axios');

// Configurações (ajustar conforme necessário)
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://oujlbmfqsgwsxddgualz.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'your-anon-key';
const EVOLUTION_API_URL = process.env.EVOLUTION_API_URL || 'https://evolution-api.ab7digital.com.br';
const EVOLUTION_API_KEY = process.env.EVOLUTION_API_KEY || 'your-api-key';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function testInstanceSync() {
  console.log('🔍 Testando sincronização de instâncias...');
  
  try {
    // 1. Buscar instâncias no Supabase
    const { data: supabaseInstances, error } = await supabase
      .from('whatsapp_connection')
      .select('*')
      .in('status', ['qr_ready', 'connected', 'disconnected']);
    
    if (error) {
      console.error('❌ Erro ao buscar instâncias no Supabase:', error);
      return;
    }
    
    console.log(`📊 Encontradas ${supabaseInstances.length} instâncias no Supabase`);
    
    // 2. Verificar cada instância na Evolution API
    for (const instance of supabaseInstances) {
      console.log(`\n🔍 Verificando instância: ${instance.instance_name}`);
      
      try {
        const response = await axios.get(
          `${EVOLUTION_API_URL}/instance/connectionState/${instance.instance_name}`,
          {
            headers: {
              'apikey': EVOLUTION_API_KEY
            },
            timeout: 10000
          }
        );
        
        console.log(`✅ Instância ${instance.instance_name} existe na Evolution API`);
        console.log(`   Status Supabase: ${instance.status}`);
        console.log(`   Status Evolution: ${response.data?.instance?.state || 'unknown'}`);
        
        // Verificar se há inconsistência
        if (instance.status === 'qr_ready' && response.data?.instance?.state === 'open') {
          console.log(`⚠️  Inconsistência detectada: Supabase=${instance.status}, Evolution=${response.data.instance.state}`);
        }
        
      } catch (apiError) {
        if (apiError.response?.status === 404) {
          console.log(`❌ Instância ${instance.instance_name} NÃO existe na Evolution API (órfã)`);
          console.log(`   Status no Supabase: ${instance.status}`);
          console.log(`   Recomendação: Limpar ou recriar instância`);
        } else {
          console.log(`⚠️  Erro ao verificar instância ${instance.instance_name}:`, apiError.message);
        }
      }
    }
    
  } catch (error) {
    console.error('❌ Erro geral no teste:', error);
  }
}

async function testQRCodeGeneration(instanceName) {
  console.log(`\n🔍 Testando geração de QR Code para: ${instanceName}`);
  
  try {
    // Simular o fluxo de geração de QR Code
    console.log('1. Verificando se instância existe...');
    
    const response = await axios.get(
      `${EVOLUTION_API_URL}/instance/connectionState/${instanceName}`,
      {
        headers: {
          'apikey': EVOLUTION_API_KEY
        },
        timeout: 10000
      }
    );
    
    console.log('✅ Instância existe na Evolution API');
    console.log('2. Tentando obter QR Code...');
    
    const qrResponse = await axios.get(
      `${EVOLUTION_API_URL}/instance/qr/${instanceName}`,
      {
        headers: {
          'apikey': EVOLUTION_API_KEY
        },
        timeout: 15000
      }
    );
    
    if (qrResponse.data?.qrcode) {
      console.log('✅ QR Code obtido com sucesso');
      console.log('   Tamanho do QR Code:', qrResponse.data.qrcode.length, 'caracteres');
    } else {
      console.log('⚠️  QR Code não disponível na resposta');
    }
    
  } catch (error) {
    if (error.response?.status === 404) {
      console.log('❌ Instância não encontrada - testando limpeza automática...');
      
      // Simular limpeza automática
      const { error: updateError } = await supabase
        .from('whatsapp_connection')
        .update({
          status: 'error',
          qr_code: null,
          updated_at: new Date().toISOString(),
          error_message: 'Instância não encontrada na Evolution API - limpeza automática (teste)'
        })
        .eq('instance_name', instanceName);
      
      if (updateError) {
        console.log('❌ Erro ao limpar instância órfã:', updateError);
      } else {
        console.log('✅ Instância órfã limpa automaticamente');
      }
    } else {
      console.log('❌ Erro ao obter QR Code:', error.message);
    }
  }
}

async function main() {
  console.log('🚀 Iniciando testes das correções do WhatsApp\n');
  
  // Teste 1: Sincronização geral
  await testInstanceSync();
  
  // Teste 2: Geração de QR Code (se houver instância para testar)
  const testInstanceName = process.argv[2];
  if (testInstanceName) {
    await testQRCodeGeneration(testInstanceName);
  } else {
    console.log('\n💡 Para testar geração de QR Code específica, execute:');
    console.log('   node test-whatsapp-fixes.js <nome-da-instancia>');
  }
  
  console.log('\n✅ Testes concluídos!');
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  testInstanceSync,
  testQRCodeGeneration
};