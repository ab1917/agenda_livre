#!/usr/bin/env node

/**
 * Script para testar os novos nós do workflow N8N para busca de instâncias da Evolution API
 * Simula o comportamento dos nós: Fetch Evolution Instances -> Process Instances List -> Find Specific Instance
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
  N8N: {
    baseUrl: 'https://n8n.ab7digital.com.br',
    webhookPath: '/webhook/evolution-api-multi/evolution-api/connection-status'
  }
};

/**
 * Função para fazer requisições HTTP/HTTPS
 */
function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const isHttps = urlObj.protocol === 'https:';
    const client = isHttps ? https : http;
    
    const requestOptions = {
      hostname: urlObj.hostname,
      port: urlObj.port || (isHttps ? 443 : 80),
      path: urlObj.pathname + urlObj.search,
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'apikey': options.apiKey || CONFIG.EVOLUTION_API.apiKey,
        ...options.headers
      },
      timeout: options.timeout || CONFIG.EVOLUTION_API.timeout
    };

    console.log(`🌐 ${options.method || 'GET'} ${url}`);

    const req = client.request(requestOptions, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            data: jsonData
          });
        } catch (error) {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            data: data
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
      req.write(JSON.stringify(options.body));
    }
    
    req.end();
  });
}

/**
 * Simular o nó "Fetch Evolution Instances" do N8N
 */
async function simulateFetchEvolutionInstances() {
  console.log('\n🔍 === SIMULANDO NÓ: Fetch Evolution Instances ===');
  
  try {
    const url = `${CONFIG.EVOLUTION_API.baseUrl}/instance/fetchInstances`;
    const response = await makeRequest(url, {
      method: 'GET',
      apiKey: CONFIG.EVOLUTION_API.apiKey
    });
    
    console.log(`📡 Status: ${response.statusCode}`);
    
    if (response.statusCode === 200) {
      console.log('✅ Instâncias obtidas com sucesso');
      console.log(`📊 Total de instâncias: ${Array.isArray(response.data) ? response.data.length : 'N/A'}`);
      return response.data;
    } else {
      console.error('❌ Erro ao buscar instâncias:', response.data);
      return null;
    }
  } catch (error) {
    console.error('❌ Erro na requisição:', error.message);
    return null;
  }
}

/**
 * Simular o nó "Process Instances List" do N8N
 */
function simulateProcessInstancesList(response) {
  console.log('\n📋 === SIMULANDO NÓ: Process Instances List ===');
  
  // Código exato do nó Function no N8N
  console.log('📋 Processando lista de instâncias...');
  
  if (!response) {
    console.log('❌ Resposta vazia da API');
    return {
      success: false,
      error: 'Resposta vazia da Evolution API',
      instances: [],
      total: 0
    };
  }
  
  console.log('Resposta da API:', JSON.stringify(response, null, 2).substring(0, 500) + '...');
  
  // Extrair instâncias (pode estar em response.data ou diretamente em response)
  let instances = [];
  if (Array.isArray(response)) {
    instances = response;
  } else if (response.data && Array.isArray(response.data)) {
    instances = response.data;
  } else if (response.instances && Array.isArray(response.instances)) {
    instances = response.instances;
  } else {
    console.log('⚠️ Formato de resposta não reconhecido, tentando extrair dados...');
    // Tentar encontrar array de instâncias em qualquer propriedade
    for (const key in response) {
      if (Array.isArray(response[key])) {
        instances = response[key];
        break;
      }
    }
  }
  
  console.log(`✅ Encontradas ${instances.length} instâncias`);
  
  // Processar cada instância
  const processedInstances = instances.map((instance, index) => {
    const instanceData = {
      instanceName: instance.instanceName || instance.name || instance.instance || `instance_${index}`,
      status: instance.status || instance.state || 'unknown',
      connectionStatus: instance.connectionStatus || instance.connection || 'disconnected',
      qrcode: instance.qrcode || null,
      webhook: instance.webhook || null,
      events: instance.events || [],
      created: instance.created || instance.createdAt || null,
      updated: instance.updated || instance.updatedAt || new Date().toISOString(),
      rawData: instance
    };
    
    console.log(`📱 Instância ${instanceData.instanceName}: ${instanceData.status}`);
    return instanceData;
  });
  
  const result = {
    success: true,
    instances: processedInstances,
    total: processedInstances.length,
    timestamp: new Date().toISOString(),
    rawResponse: response
  };
  
  console.log('✅ Processamento concluído');
  return result;
}

/**
 * Simular o nó "Find Specific Instance" do N8N
 */
function simulateFindSpecificInstance(instancesList, targetInstanceName) {
  console.log('\n🎯 === SIMULANDO NÓ: Find Specific Instance ===');
  
  // Código exato do nó Function no N8N
  console.log('🔍 Buscando instância específica...');
  
  if (!instancesList.success) {
    throw new Error('❌ Falha ao obter lista de instâncias: ' + instancesList.error);
  }
  
  if (!targetInstanceName) {
    throw new Error('❌ Nome da instância não fornecido');
  }
  
  console.log(`🎯 Procurando por instância: ${targetInstanceName}`);
  console.log(`📋 Total de instâncias disponíveis: ${instancesList.total}`);
  
  // Buscar a instância específica
  const foundInstance = instancesList.instances.find(instance => 
    instance.instanceName === targetInstanceName ||
    instance.instanceName.toLowerCase() === targetInstanceName.toLowerCase()
  );
  
  if (!foundInstance) {
    console.log('❌ Instância não encontrada');
    console.log('📋 Instâncias disponíveis:', instancesList.instances.map(i => i.instanceName));
    
    return {
      success: false,
      error: `Instância '${targetInstanceName}' não encontrada`,
      availableInstances: instancesList.instances.map(i => i.instanceName),
      total: instancesList.total
    };
  }
  
  console.log('✅ Instância encontrada!');
  console.log('📱 Nome:', foundInstance.instanceName);
  console.log('🔗 Status:', foundInstance.status);
  console.log('📡 Conexão:', foundInstance.connectionStatus);
  
  return {
    success: true,
    instance: foundInstance,
    searchedFor: targetInstanceName,
    timestamp: new Date().toISOString()
  };
}

/**
 * Testar integração completa dos nós
 */
async function testCompleteFlow() {
  console.log('\n🚀 === TESTE COMPLETO DO FLUXO N8N ===');
  
  try {
    // Passo 1: Buscar todas as instâncias
    const rawResponse = await simulateFetchEvolutionInstances();
    
    if (!rawResponse) {
      console.log('❌ Falha no primeiro nó. Encerrando teste.');
      return;
    }
    
    // Passo 2: Processar lista de instâncias
    const processedList = simulateProcessInstancesList(rawResponse);
    
    if (!processedList.success) {
      console.log('❌ Falha no segundo nó. Encerrando teste.');
      return;
    }
    
    // Passo 3: Buscar instância específica (primeira da lista)
    if (processedList.instances.length > 0) {
      const firstInstanceName = processedList.instances[0].instanceName;
      const searchResult = simulateFindSpecificInstance(processedList, firstInstanceName);
      
      console.log('\n📊 === RESULTADO FINAL ===');
      if (searchResult.success) {
        console.log('✅ Fluxo completo executado com sucesso!');
        console.log('📱 Instância encontrada:', searchResult.instance.instanceName);
        console.log('🔗 Status:', searchResult.instance.status);
        console.log('📡 Conexão:', searchResult.instance.connectionStatus);
      } else {
        console.log('❌ Falha na busca específica:', searchResult.error);
      }
    } else {
      console.log('⚠️ Nenhuma instância disponível para teste de busca específica');
    }
    
    // Teste adicional: Buscar instância inexistente
    console.log('\n🔍 === TESTE ADICIONAL: Instância Inexistente ===');
    const notFoundResult = simulateFindSpecificInstance(processedList, 'instancia_inexistente_teste');
    console.log('📋 Resultado esperado (não encontrada):', notFoundResult.success ? '❌ ERRO' : '✅ OK');
    
    console.log('\n🎉 === TESTE COMPLETO FINALIZADO ===');
    console.log(`📊 Total de instâncias encontradas: ${processedList.total}`);
    console.log('📋 Instâncias disponíveis:');
    processedList.instances.forEach((instance, index) => {
      console.log(`   ${index + 1}. ${instance.instanceName} (${instance.status})`);
    });
    
  } catch (error) {
    console.error('❌ Erro durante o teste:', error.message);
  }
}

/**
 * Função principal
 */
async function main() {
  console.log('🚀 === TESTE DOS NOVOS NÓS N8N PARA EVOLUTION API ===');
  console.log(`🌐 Evolution API: ${CONFIG.EVOLUTION_API.baseUrl}`);
  console.log(`🔑 API Key: ${CONFIG.EVOLUTION_API.apiKey.substring(0, 10)}...`);
  console.log('');
  
  await testCompleteFlow();
}

// Executar se chamado diretamente
if (require.main === module) {
  main();
}

module.exports = {
  simulateFetchEvolutionInstances,
  simulateProcessInstancesList,
  simulateFindSpecificInstance,
  testCompleteFlow,
  CONFIG
};