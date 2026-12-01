#!/usr/bin/env node

/**
 * Script para testar o fluxo completo de conexão entre Evolution API, aplicação e banco de dados
 * Foca na instância agenda_livre_28d68ffa_8c29_4387_ac25_5ce9d736e3ee
 */

const https = require('https');
const http = require('http');

// Configurações
const CONFIG = {
  EVOLUTION_API: {
    baseUrl: 'https://evo.ab7digital.com.br',
    apiKey: 'ODRlMTk3Y2YtY2VmMS00NzczLWFkYTAtODljM2ZmMDIxZTRj',
    timeout: 10000
  },
  SUPABASE: {
    url: 'https://oujlbmfqsgwsxddgualz.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18'
  },
  N8N: {
    webhookUrl: 'https://n8n.ab7digital.com.br/webhook/whatsapp-connection'
  },
  TARGET_INSTANCE: 'agenda_livre_28d68ffa_8c29_4387_ac25_5ce9d736e3ee'
};

/**
 * Função auxiliar para fazer requisições HTTP/HTTPS
 */
function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const isHttps = urlObj.protocol === 'https:';
    const lib = isHttps ? https : http;
    
    const requestOptions = {
      hostname: urlObj.hostname,
      port: urlObj.port || (isHttps ? 443 : 80),
      path: urlObj.pathname + urlObj.search,
      method: options.method || 'GET',
      headers: {
        'User-Agent': 'Connection-Test-Script/1.0',
        ...options.headers
      },
      timeout: CONFIG.EVOLUTION_API.timeout
    };
    
    const req = lib.request(requestOptions, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const parsedData = data ? JSON.parse(data) : null;
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            data: parsedData,
            rawData: data
          });
        } catch (e) {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            data: null,
            rawData: data
          });
        }
      });
    });
    
    req.on('error', (error) => {
      reject(error);
    });
    
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });
    
    if (options.body) {
      req.write(options.body);
    }
    
    req.end();
  });
}

/**
 * Teste 1: Verificar se a Evolution API está respondendo
 */
async function testEvolutionApiConnectivity() {
  console.log('\n🔍 === TESTE 1: Conectividade Evolution API ===');
  
  try {
    const response = await makeRequest(`${CONFIG.EVOLUTION_API.baseUrl}/instance/fetchInstances`, {
      method: 'GET',
      headers: {
        'apikey': CONFIG.EVOLUTION_API.apiKey,
        'Content-Type': 'application/json'
      }
    });
    
    console.log(`📡 Status: ${response.statusCode}`);
    
    if (response.statusCode === 200) {
      console.log('✅ Evolution API está respondendo');
      const instances = Array.isArray(response.data) ? response.data : [];
      console.log(`📊 Total de instâncias: ${instances.length}`);
      
      // Verificar se nossa instância específica existe
      const targetInstance = instances.find(inst => inst.instanceName === CONFIG.TARGET_INSTANCE);
      if (targetInstance) {
        console.log('✅ Instância alvo encontrada na Evolution API');
        console.log(`📱 Status: ${targetInstance.connectionStatus}`);
        return { success: true, instanceFound: true, instanceData: targetInstance };
      } else {
        console.log('❌ Instância alvo NÃO encontrada na Evolution API');
        return { success: true, instanceFound: false };
      }
    } else {
      console.log('❌ Evolution API retornou erro:', response.statusCode);
      return { success: false, error: response.rawData };
    }
  } catch (error) {
    console.log('❌ Erro ao conectar com Evolution API:', error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Teste 2: Verificar status específico da instância na Evolution API
 */
async function testInstanceStatus() {
  console.log('\n🔍 === TESTE 2: Status da Instância na Evolution API ===');
  
  try {
    // Tentar endpoint connectionState
    let response;
    try {
      response = await makeRequest(`${CONFIG.EVOLUTION_API.baseUrl}/instance/connectionState/${CONFIG.TARGET_INSTANCE}`, {
        method: 'GET',
        headers: {
          'apikey': CONFIG.EVOLUTION_API.apiKey,
          'Content-Type': 'application/json'
        }
      });
    } catch (error) {
      console.log('⚠️ Endpoint connectionState falhou, tentando alternativo...');
      
      // Tentar endpoint alternativo
      response = await makeRequest(`${CONFIG.EVOLUTION_API.baseUrl}/instance/connect/${CONFIG.TARGET_INSTANCE}`, {
        method: 'GET',
        headers: {
          'apikey': CONFIG.EVOLUTION_API.apiKey,
          'Content-Type': 'application/json'
        }
      });
    }
    
    console.log(`📡 Status: ${response.statusCode}`);
    
    if (response.statusCode === 200) {
      console.log('✅ Status da instância obtido com sucesso');
      console.log('📊 Dados:', JSON.stringify(response.data, null, 2));
      return { success: true, data: response.data };
    } else {
      console.log('❌ Erro ao obter status:', response.rawData);
      return { success: false, error: response.rawData };
    }
  } catch (error) {
    console.log('❌ Erro ao verificar status da instância:', error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Teste 3: Verificar registro no banco de dados Supabase
 */
async function testSupabaseConnection() {
  console.log('\n🔍 === TESTE 3: Registro no Banco Supabase ===');
  
  try {
    // Verificar na tabela whatsapp_connection
    const response = await makeRequest(`${CONFIG.SUPABASE.url}/rest/v1/whatsapp_connection?instance_name=eq.${CONFIG.TARGET_INSTANCE}&select=*`, {
      method: 'GET',
      headers: {
        'apikey': CONFIG.SUPABASE.anonKey,
        'Authorization': `Bearer ${CONFIG.SUPABASE.anonKey}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log(`📡 Status: ${response.statusCode}`);
    
    if (response.statusCode === 200) {
      const connections = Array.isArray(response.data) ? response.data : [];
      console.log(`📊 Registros encontrados: ${connections.length}`);
      
      if (connections.length > 0) {
        console.log('✅ Instância encontrada no banco de dados');
        console.log('📊 Dados:', JSON.stringify(connections[0], null, 2));
        return { success: true, found: true, data: connections[0] };
      } else {
        console.log('❌ Instância NÃO encontrada no banco de dados');
        return { success: true, found: false };
      }
    } else {
      console.log('❌ Erro ao consultar Supabase:', response.rawData);
      return { success: false, error: response.rawData };
    }
  } catch (error) {
    console.log('❌ Erro ao conectar com Supabase:', error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Teste 4: Verificar profissional associado
 */
async function testProfessionalAssociation() {
  console.log('\n🔍 === TESTE 4: Associação com Profissional ===');
  
  try {
    const response = await makeRequest(`${CONFIG.SUPABASE.url}/rest/v1/professionals?evolution_instance_id=eq.${CONFIG.TARGET_INSTANCE}&select=id,name,evolution_instance_id`, {
      method: 'GET',
      headers: {
        'apikey': CONFIG.SUPABASE.anonKey,
        'Authorization': `Bearer ${CONFIG.SUPABASE.anonKey}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log(`📡 Status: ${response.statusCode}`);
    
    if (response.statusCode === 200) {
      const professionals = Array.isArray(response.data) ? response.data : [];
      console.log(`📊 Profissionais encontrados: ${professionals.length}`);
      
      if (professionals.length > 0) {
        console.log('✅ Profissional associado encontrado');
        console.log('📊 Dados:', JSON.stringify(professionals[0], null, 2));
        return { success: true, found: true, data: professionals[0] };
      } else {
        console.log('❌ Nenhum profissional associado à instância');
        return { success: true, found: false };
      }
    } else {
      console.log('❌ Erro ao consultar profissionais:', response.rawData);
      return { success: false, error: response.rawData };
    }
  } catch (error) {
    console.log('❌ Erro ao verificar associação:', error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Teste 5: Verificar webhook N8N
 */
async function testN8NWebhook() {
  console.log('\n🔍 === TESTE 5: Webhook N8N ===');
  
  try {
    // Simular um evento de conexão
    const testPayload = {
      event: 'connection.update',
      instance: CONFIG.TARGET_INSTANCE,
      data: {
        state: 'open',
        instance: {
          instanceName: CONFIG.TARGET_INSTANCE,
          owner: '5511999999999'
        }
      }
    };
    
    const response = await makeRequest(CONFIG.N8N.webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testPayload)
    });
    
    console.log(`📡 Status: ${response.statusCode}`);
    
    if (response.statusCode >= 200 && response.statusCode < 300) {
      console.log('✅ Webhook N8N está respondendo');
      console.log('📊 Resposta:', response.rawData);
      return { success: true, data: response.data };
    } else {
      console.log('❌ Webhook N8N retornou erro:', response.statusCode);
      return { success: false, error: response.rawData };
    }
  } catch (error) {
    console.log('❌ Erro ao testar webhook N8N:', error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Função principal
 */
async function main() {
  console.log('🚀 === TESTE DE CONECTIVIDADE COMPLETA ===');
  console.log(`🎯 Instância alvo: ${CONFIG.TARGET_INSTANCE}`);
  console.log(`⏰ Iniciado em: ${new Date().toLocaleString()}`);
  
  const results = {
    evolutionApi: null,
    instanceStatus: null,
    supabaseConnection: null,
    professionalAssociation: null,
    n8nWebhook: null
  };
  
  // Executar todos os testes
  results.evolutionApi = await testEvolutionApiConnectivity();
  results.instanceStatus = await testInstanceStatus();
  results.supabaseConnection = await testSupabaseConnection();
  results.professionalAssociation = await testProfessionalAssociation();
  results.n8nWebhook = await testN8NWebhook();
  
  // Resumo final
  console.log('\n📊 === RESUMO DOS TESTES ===');
  console.log(`Evolution API: ${results.evolutionApi.success ? '✅' : '❌'}`);
  console.log(`Status da Instância: ${results.instanceStatus.success ? '✅' : '❌'}`);
  console.log(`Banco Supabase: ${results.supabaseConnection.success ? '✅' : '❌'}`);
  console.log(`Associação Profissional: ${results.professionalAssociation.success ? '✅' : '❌'}`);
  console.log(`Webhook N8N: ${results.n8nWebhook.success ? '✅' : '❌'}`);
  
  // Diagnóstico
  console.log('\n🔍 === DIAGNÓSTICO ===');
  
  if (!results.evolutionApi.success) {
    console.log('❌ PROBLEMA: Evolution API não está acessível');
    console.log('   Solução: Verificar se o serviço está rodando e a chave da API está correta');
  } else if (!results.evolutionApi.instanceFound) {
    console.log('❌ PROBLEMA: Instância não existe na Evolution API');
    console.log('   Solução: Criar a instância na Evolution API ou verificar o nome');
  }
  
  if (!results.supabaseConnection.success) {
    console.log('❌ PROBLEMA: Não foi possível conectar ao Supabase');
    console.log('   Solução: Verificar credenciais e conectividade');
  } else if (!results.supabaseConnection.found) {
    console.log('❌ PROBLEMA: Instância não está registrada no banco de dados');
    console.log('   Solução: Executar processo de registro da instância');
  }
  
  if (!results.professionalAssociation.found) {
    console.log('❌ PROBLEMA: Nenhum profissional associado à instância');
    console.log('   Solução: Associar a instância a um profissional válido');
  }
  
  if (!results.n8nWebhook.success) {
    console.log('❌ PROBLEMA: Webhook N8N não está funcionando');
    console.log('   Solução: Verificar se o N8N está rodando e o workflow está ativo');
  }
  
  console.log('\n✅ Teste concluído!');
}

// Executar o teste
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { main };