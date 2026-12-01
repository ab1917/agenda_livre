#!/usr/bin/env node

/**
 * Script de diagnóstico para problemas de WhatsApp no iOS
 * Identifica problemas específicos de conectividade e configuração
 */

const https = require('https');
const http = require('http');
const { URL } = require('url');

// Configurações da Evolution API
const EVOLUTION_CONFIG = {
  URL: 'https://evo.ab7digital.com.br',
  KEY: 'ODRlMTk3Y2YtY2VmMS00NzczLWFkYTAtODljM2ZmMDIxZTRj',
  INSTANCE_NAME: 'prof_87aebc36_62b9_4481_bb3b_4b997b8149b2'
};

// Função para fazer requisições HTTP/HTTPS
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
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
        ...options.headers
      },
      timeout: 30000
    };
    
    const req = client.request(requestOptions, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const result = {
            statusCode: res.statusCode,
            headers: res.headers,
            body: data
          };
          
          if (res.headers['content-type']?.includes('application/json')) {
            try {
              result.json = JSON.parse(data);
            } catch (e) {
              result.parseError = e.message;
            }
          }
          
          resolve(result);
        } catch (error) {
          reject(error);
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
      req.write(typeof options.body === 'string' ? options.body : JSON.stringify(options.body));
    }
    
    req.end();
  });
}

// Função para testar conectividade básica
async function testBasicConnectivity() {
  console.log('\n🔍 1. Testando conectividade básica com Evolution API...');
  
  try {
    const response = await makeRequest(`${EVOLUTION_CONFIG.URL}/instance/fetchInstances`, {
      method: 'GET',
      headers: {
        'apikey': EVOLUTION_CONFIG.KEY
      }
    });
    
    console.log(`✅ Status: ${response.statusCode}`);
    console.log(`✅ Headers: ${JSON.stringify(response.headers, null, 2)}`);
    
    if (response.statusCode === 200) {
      console.log('✅ Conectividade básica: OK');
      if (response.json) {
        console.log(`✅ Instâncias encontradas: ${response.json.length || 0}`);
        return response.json;
      }
    } else {
      console.log(`❌ Erro de conectividade: ${response.statusCode}`);
      console.log(`❌ Resposta: ${response.body}`);
    }
  } catch (error) {
    console.log(`❌ Erro de rede: ${error.message}`);
  }
  
  return null;
}

// Função para testar criação de instância
async function testInstanceCreation() {
  console.log('\n🔍 2. Testando criação de instância...');
  
  const testInstanceName = `test_ios_${Date.now()}`;
  
  try {
    const response = await makeRequest(`${EVOLUTION_CONFIG.URL}/instance/create`, {
      method: 'POST',
      headers: {
        'apikey': EVOLUTION_CONFIG.KEY
      },
      body: {
        instanceName: testInstanceName,
        qrcode: true,
        integration: 'WHATSAPP-BAILEYS',
        webhook_url: `https://n8n.ab7digital.com.br/webhook/evolution-api/connection-status/${testInstanceName}`
      }
    });
    
    console.log(`✅ Status criação: ${response.statusCode}`);
    
    if (response.statusCode === 201 || response.statusCode === 200) {
      console.log('✅ Instância criada com sucesso');
      
      // Tentar deletar a instância de teste
      setTimeout(async () => {
        try {
          await makeRequest(`${EVOLUTION_CONFIG.URL}/instance/delete/${testInstanceName}`, {
            method: 'DELETE',
            headers: {
              'apikey': EVOLUTION_CONFIG.KEY
            }
          });
          console.log('🧹 Instância de teste removida');
        } catch (e) {
          console.log('⚠️ Erro ao remover instância de teste:', e.message);
        }
      }, 5000);
      
      return true;
    } else {
      console.log(`❌ Erro na criação: ${response.statusCode}`);
      console.log(`❌ Resposta: ${response.body}`);
    }
  } catch (error) {
    console.log(`❌ Erro ao criar instância: ${error.message}`);
  }
  
  return false;
}

// Função para testar QR Code
async function testQRCodeGeneration() {
  console.log('\n🔍 3. Testando geração de QR Code...');
  
  try {
    const response = await makeRequest(`${EVOLUTION_CONFIG.URL}/instance/connect/${EVOLUTION_CONFIG.INSTANCE_NAME}`, {
      method: 'GET',
      headers: {
        'apikey': EVOLUTION_CONFIG.KEY
      }
    });
    
    console.log(`✅ Status QR: ${response.statusCode}`);
    
    if (response.statusCode === 200) {
      console.log('✅ QR Code endpoint acessível');
      if (response.json && response.json.qrcode) {
        console.log('✅ QR Code presente na resposta');
        console.log(`✅ Tamanho do QR: ${response.json.qrcode.length} caracteres`);
      } else {
        console.log('⚠️ QR Code não encontrado na resposta');
      }
    } else {
      console.log(`❌ Erro no QR Code: ${response.statusCode}`);
      console.log(`❌ Resposta: ${response.body}`);
    }
  } catch (error) {
    console.log(`❌ Erro ao obter QR Code: ${error.message}`);
  }
}

// Função para testar headers específicos do iOS
async function testIOSSpecificHeaders() {
  console.log('\n🔍 4. Testando headers específicos do iOS...');
  
  const iosHeaders = {
    'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    'Accept': 'application/json, text/plain, */*',
    'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
    'Accept-Encoding': 'gzip, deflate, br',
    'Connection': 'keep-alive',
    'Sec-Fetch-Dest': 'empty',
    'Sec-Fetch-Mode': 'cors',
    'Sec-Fetch-Site': 'cross-site'
  };
  
  try {
    const response = await makeRequest(`${EVOLUTION_CONFIG.URL}/instance/fetchInstances`, {
      method: 'GET',
      headers: {
        'apikey': EVOLUTION_CONFIG.KEY,
        ...iosHeaders
      }
    });
    
    console.log(`✅ Status com headers iOS: ${response.statusCode}`);
    
    if (response.statusCode === 200) {
      console.log('✅ Headers iOS aceitos pela API');
    } else {
      console.log(`❌ Problema com headers iOS: ${response.statusCode}`);
    }
  } catch (error) {
    console.log(`❌ Erro com headers iOS: ${error.message}`);
  }
}

// Função para testar CORS
async function testCORSPolicy() {
  console.log('\n🔍 5. Testando política CORS...');
  
  try {
    const response = await makeRequest(`${EVOLUTION_CONFIG.URL}/instance/fetchInstances`, {
      method: 'OPTIONS',
      headers: {
        'Origin': 'https://agendalivre.ab7digital.com.br',
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers': 'apikey, content-type'
      }
    });
    
    console.log(`✅ Status CORS: ${response.statusCode}`);
    console.log(`✅ CORS Headers: ${JSON.stringify(response.headers, null, 2)}`);
    
    const corsHeaders = response.headers;
    if (corsHeaders['access-control-allow-origin']) {
      console.log('✅ CORS configurado');
    } else {
      console.log('⚠️ CORS pode estar bloqueando requisições do navegador');
    }
  } catch (error) {
    console.log(`❌ Erro ao testar CORS: ${error.message}`);
  }
}

// Função principal
async function main() {
  console.log('🔧 Diagnóstico de Problemas WhatsApp no iOS');
  console.log('=' .repeat(50));
  
  const instances = await testBasicConnectivity();
  await testInstanceCreation();
  await testQRCodeGeneration();
  await testIOSSpecificHeaders();
  await testCORSPolicy();
  
  console.log('\n📋 Resumo do Diagnóstico:');
  console.log('=' .repeat(30));
  
  if (instances && instances.length > 0) {
    console.log(`✅ ${instances.length} instância(s) encontrada(s)`);
    instances.forEach((instance, index) => {
      console.log(`   ${index + 1}. ${instance.instanceName || instance.instance} - Status: ${instance.status || 'unknown'}`);
    });
  } else {
    console.log('❌ Nenhuma instância encontrada');
  }
  
  console.log('\n🔧 Possíveis Soluções:');
  console.log('1. Verificar se a chave da API está correta');
  console.log('2. Verificar conectividade de rede no dispositivo iOS');
  console.log('3. Verificar se há bloqueios de CORS no navegador');
  console.log('4. Tentar usar um proxy ou Edge Function para contornar limitações do iOS');
  console.log('5. Verificar se o certificado SSL da Evolution API é válido');
  
  console.log('\n✅ Diagnóstico concluído!');
}

// Executar diagnóstico
main().catch(console.error);