#!/usr/bin/env node

/**
 * Script para testar a busca de instâncias na Evolution API
 * Este script simula o comportamento dos novos nós adicionados ao workflow N8N
 */

const https = require('https');
const http = require('http');

// Configurações da Evolution API
const EVOLUTION_CONFIG = {
  baseUrl: 'https://evo.ab7digital.com.br',
  apiKey: 'ODRlMTk3Y2YtY2VmMS00NzczLWFkYTAtODljM2ZmMDIxZTRj', // Chave encontrada nos testes do webhook
  timeout: 10000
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
        'apikey': options.apiKey || EVOLUTION_CONFIG.apiKey,
        ...options.headers
      },
      timeout: options.timeout || EVOLUTION_CONFIG.timeout
    };

    console.log(`🌐 Fazendo requisição: ${options.method || 'GET'} ${url}`);
    console.log(`🔑 API Key: ${requestOptions.headers.apikey}`);

    const req = client.request(requestOptions, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        console.log(`📡 Status: ${res.statusCode}`);
        console.log(`📋 Headers:`, res.headers);
        
        try {
          const jsonData = JSON.parse(data);
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            data: jsonData
          });
        } catch (error) {
          console.log(`📄 Resposta (texto):`, data);
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            data: data
          });
        }
      });
    });

    req.on('error', (error) => {
      console.error(`❌ Erro na requisição:`, error.message);
      reject(error);
    });

    req.on('timeout', () => {
      console.error(`⏰ Timeout na requisição`);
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
 * Simular o nó "Fetch Evolution Instances"
 */
async function fetchEvolutionInstances() {
  console.log('\n🔍 === TESTE: Fetch Evolution Instances ===');
  
  try {
    const url = `${EVOLUTION_CONFIG.baseUrl}/instance/fetchInstances`;
    const response = await makeRequest(url, {
      method: 'GET',
      apiKey: EVOLUTION_CONFIG.apiKey
    });
    
    console.log('✅ Resposta recebida:');
    console.log(JSON.stringify(response.data, null, 2));
    
    return response;
  } catch (error) {
    console.error('❌ Erro ao buscar instâncias:', error.message);
    return null;
  }
}

/**
 * Simular o nó "Process Instances List"
 */
function processInstancesList(response) {
  console.log('\n📋 === TESTE: Process Instances List ===');
  
  if (!response || !response.data) {
    console.log('❌ Resposta vazia da API');
    return {
      success: false,
      error: 'Resposta vazia da Evolution API',
      instances: [],
      total: 0
    };
  }
  
  const responseData = response.data;
  console.log('📊 Processando resposta:', JSON.stringify(responseData, null, 2));
  
  // Extrair instâncias (pode estar em response.data ou diretamente em response)
  let instances = [];
  if (Array.isArray(responseData)) {
    instances = responseData;
  } else if (responseData.data && Array.isArray(responseData.data)) {
    instances = responseData.data;
  } else if (responseData.instances && Array.isArray(responseData.instances)) {
    instances = responseData.instances;
  } else {
    console.log('⚠️ Formato de resposta não reconhecido, tentando extrair dados...');
    // Tentar encontrar array de instâncias em qualquer propriedade
    for (const key in responseData) {
      if (Array.isArray(responseData[key])) {
        instances = responseData[key];
        console.log(`📦 Encontrado array em '${key}' com ${instances.length} itens`);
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
    rawResponse: responseData
  };
  
  console.log('✅ Processamento concluído:', {
    total: result.total,
    instanceNames: result.instances.map(i => i.instanceName)
  });
  
  return result;
}

/**
 * Simular o nó "Find Specific Instance"
 */
function findSpecificInstance(instancesList, targetInstanceName) {
  console.log('\n🎯 === TESTE: Find Specific Instance ===');
  
  if (!instancesList.success) {
    throw new Error('❌ Falha ao obter lista de instâncias: ' + instancesList.error);
  }
  
  if (!targetInstanceName) {
    throw new Error('❌ Nome da instância não fornecido');
  }
  
  console.log(`🔍 Procurando por instância: ${targetInstanceName}`);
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
 * Função principal de teste
 */
async function runTests() {
  console.log('🚀 === INICIANDO TESTES DA EVOLUTION API ===');
  console.log(`🌐 URL Base: ${EVOLUTION_CONFIG.baseUrl}`);
  console.log(`🔑 API Key: ${EVOLUTION_CONFIG.apiKey}`);
  
  try {
    // Teste 1: Buscar todas as instâncias
    const response = await fetchEvolutionInstances();
    
    if (!response) {
      console.log('❌ Falha ao buscar instâncias. Encerrando testes.');
      return;
    }
    
    // Teste 2: Processar lista de instâncias
    const processedList = processInstancesList(response);
    
    if (!processedList.success) {
      console.log('❌ Falha ao processar lista. Encerrando testes.');
      return;
    }
    
    // Teste 3: Buscar instância específica (se houver alguma)
    if (processedList.instances.length > 0) {
      const firstInstanceName = processedList.instances[0].instanceName;
      const searchResult = findSpecificInstance(processedList, firstInstanceName);
      
      console.log('\n🎯 Resultado da busca específica:');
      console.log(JSON.stringify(searchResult, null, 2));
    } else {
      console.log('\n⚠️ Nenhuma instância encontrada para teste de busca específica');
    }
    
    // Teste 4: Buscar instância inexistente
    console.log('\n🔍 === TESTE: Buscar instância inexistente ===');
    const notFoundResult = findSpecificInstance(processedList, 'instancia_inexistente');
    console.log('📋 Resultado (instância inexistente):');
    console.log(JSON.stringify(notFoundResult, null, 2));
    
    console.log('\n✅ === TODOS OS TESTES CONCLUÍDOS ===');
    
  } catch (error) {
    console.error('❌ Erro durante os testes:', error.message);
  }
}

// Executar os testes
if (require.main === module) {
  runTests();
}

module.exports = {
  fetchEvolutionInstances,
  processInstancesList,
  findSpecificInstance,
  makeRequest,
  EVOLUTION_CONFIG
};