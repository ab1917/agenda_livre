#!/usr/bin/env node

/**
 * Script de teste para o workflow N8N WhatsApp Multi-Client
 * Testa o fluxo completo de criação, atualização e deleção de instâncias
 * Baseado no arquivo: /www/wwwroot/agenda_livre/n8n/whatsapp_connection_workflow_multi_client.json
 */

const https = require('https');
const http = require('http');
const { URL } = require('url');

// Configurações do teste
const CONFIG = {
  N8N_WEBHOOK_URL: 'https://n8n.agendalivre.com/webhook/evolution-api-multi',
  EVOLUTION_API_URL: 'https://evo.ab7digital.com.br',
  EVOLUTION_API_KEY: 'evolution123',
  SUPABASE_URL: 'https://oujlbmfqsgwsxddgualz.supabase.co',
  TEST_INSTANCE_NAME: `test_instance_${Date.now()}`,
  TEST_PROFESSIONAL_ID: 'test-prof-123',
  TEST_PROFESSIONAL_NAME: 'Profissional Teste'
};

// Função para fazer requisições HTTP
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
        'User-Agent': 'n8n-workflow-test/1.0',
        ...options.headers
      }
    };

    const req = client.request(requestOptions, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const jsonData = data ? JSON.parse(data) : {};
          resolve({
            success: res.statusCode >= 200 && res.statusCode < 300,
            status: res.statusCode,
            data: jsonData,
            rawData: data
          });
        } catch (error) {
          resolve({
            success: res.statusCode >= 200 && res.statusCode < 300,
            status: res.statusCode,
            data: data,
            rawData: data
          });
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    if (options.body) {
      req.write(typeof options.body === 'string' ? options.body : JSON.stringify(options.body));
    }

    req.end();
  });
}

// Função para simular webhook do Evolution API
function simulateEvolutionWebhook(instanceName, event, data) {
  console.log(`\n🔔 Simulando webhook: ${event} para instância ${instanceName}`);
  
  const webhookPayload = {
    event: event,
    instanceName: instanceName,
    data: data,
    timestamp: new Date().toISOString()
  };

  return makeRequest(CONFIG.N8N_WEBHOOK_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-evolution-key': CONFIG.EVOLUTION_API_KEY
    },
    body: webhookPayload
  });
}

// Teste 1: Criar instância WhatsApp
async function testCreateInstance() {
  console.log('\n🆕 === TESTE 1: CRIAR INSTÂNCIA WHATSAPP ===');
  
  try {
    // Simular dados do profissional
    const professionalData = {
      id: CONFIG.TEST_PROFESSIONAL_ID,
      name: CONFIG.TEST_PROFESSIONAL_NAME,
      evolution_api_url: CONFIG.EVOLUTION_API_URL,
      evolution_api_key: CONFIG.EVOLUTION_API_KEY
    };

    // Simular webhook de criação de instância
    const createPayload = {
      event: 'create_instance',
      instanceName: CONFIG.TEST_INSTANCE_NAME,
      professionalId: CONFIG.TEST_PROFESSIONAL_ID,
      professionalName: CONFIG.TEST_PROFESSIONAL_NAME,
      data: {
        action: 'create',
        instanceName: CONFIG.TEST_INSTANCE_NAME,
        professionalData: professionalData
      }
    };

    console.log('📤 Enviando requisição de criação...');
    const result = await makeRequest(CONFIG.N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-evolution-key': CONFIG.EVOLUTION_API_KEY
      },
      body: createPayload
    });

    if (result.success) {
      console.log('✅ Instância criada com sucesso!');
      console.log('📊 Resposta:', JSON.stringify(result.data, null, 2));
      return true;
    } else {
      console.log('❌ Falha na criação da instância');
      console.log('📊 Status:', result.status);
      console.log('📊 Resposta:', result.rawData);
      return false;
    }
  } catch (error) {
    console.log('💥 Erro no teste de criação:', error.message);
    return false;
  }
}

// Teste 2: Simular eventos de conexão
async function testConnectionEvents() {
  console.log('\n🔗 === TESTE 2: EVENTOS DE CONEXÃO ===');
  
  const events = [
    {
      event: 'qrcode.updated',
      data: {
        qrcode: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
        state: 'qr_ready'
      }
    },
    {
      event: 'connection.update',
      data: {
        state: 'connecting',
        statusReason: 'Conectando ao WhatsApp...'
      }
    },
    {
      event: 'connection.update',
      data: {
        state: 'open',
        statusReason: 'Conectado com sucesso'
      }
    }
  ];

  for (const eventData of events) {
    try {
      console.log(`\n📡 Testando evento: ${eventData.event}`);
      const result = await simulateEvolutionWebhook(
        CONFIG.TEST_INSTANCE_NAME,
        eventData.event,
        eventData.data
      );

      if (result.success) {
        console.log(`✅ Evento ${eventData.event} processado com sucesso`);
      } else {
        console.log(`❌ Falha no processamento do evento ${eventData.event}`);
        console.log('📊 Status:', result.status);
      }

      // Aguardar um pouco entre eventos
      await new Promise(resolve => setTimeout(resolve, 1000));
    } catch (error) {
      console.log(`💥 Erro no evento ${eventData.event}:`, error.message);
    }
  }
}

// Teste 3: Atualizar instância
async function testUpdateInstance() {
  console.log('\n🔄 === TESTE 3: ATUALIZAR INSTÂNCIA ===');
  
  try {
    const updatePayload = {
      event: 'update_instance',
      instanceName: CONFIG.TEST_INSTANCE_NAME,
      data: {
        action: 'update',
        instanceName: CONFIG.TEST_INSTANCE_NAME,
        updateData: {
          webhook: CONFIG.N8N_WEBHOOK_URL,
          events: ['QRCODE_UPDATED', 'CONNECTION_UPDATE', 'MESSAGES_UPSERT']
        }
      }
    };

    console.log('📤 Enviando requisição de atualização...');
    const result = await makeRequest(CONFIG.N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-evolution-key': CONFIG.EVOLUTION_API_KEY
      },
      body: updatePayload
    });

    if (result.success) {
      console.log('✅ Instância atualizada com sucesso!');
      console.log('📊 Resposta:', JSON.stringify(result.data, null, 2));
      return true;
    } else {
      console.log('❌ Falha na atualização da instância');
      console.log('📊 Status:', result.status);
      return false;
    }
  } catch (error) {
    console.log('💥 Erro no teste de atualização:', error.message);
    return false;
  }
}

// Teste 4: Deletar instância
async function testDeleteInstance() {
  console.log('\n🗑️ === TESTE 4: DELETAR INSTÂNCIA ===');
  
  try {
    const deletePayload = {
      event: 'delete_instance',
      instanceName: CONFIG.TEST_INSTANCE_NAME,
      data: {
        action: 'delete',
        instanceName: CONFIG.TEST_INSTANCE_NAME
      }
    };

    console.log('📤 Enviando requisição de deleção...');
    const result = await makeRequest(CONFIG.N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-evolution-key': CONFIG.EVOLUTION_API_KEY
      },
      body: deletePayload
    });

    if (result.success) {
      console.log('✅ Instância deletada com sucesso!');
      console.log('📊 Resposta:', JSON.stringify(result.data, null, 2));
      return true;
    } else {
      console.log('❌ Falha na deleção da instância');
      console.log('📊 Status:', result.status);
      return false;
    }
  } catch (error) {
    console.log('💥 Erro no teste de deleção:', error.message);
    return false;
  }
}

// Teste 5: Verificar sistema de fallback
async function testFallbackSystem() {
  console.log('\n🔄 === TESTE 5: SISTEMA DE FALLBACK ===');
  
  try {
    // Simular falha no método direto
    const fallbackPayload = {
      event: 'test_fallback',
      instanceName: `fallback_test_${Date.now()}`,
      data: {
        action: 'create',
        forceFailure: true, // Força falha no primeiro método
        testFallback: true
      }
    };

    console.log('📤 Testando sistema de fallback...');
    const result = await makeRequest(CONFIG.N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-evolution-key': CONFIG.EVOLUTION_API_KEY
      },
      body: fallbackPayload
    });

    console.log('📊 Resultado do teste de fallback:');
    console.log('Status:', result.status);
    console.log('Dados:', JSON.stringify(result.data, null, 2));
    
    return result.success;
  } catch (error) {
    console.log('💥 Erro no teste de fallback:', error.message);
    return false;
  }
}

// Função principal
async function runTests() {
  console.log('🚀 === INICIANDO TESTES DO WORKFLOW N8N WHATSAPP ===');
  console.log('📋 Configurações:');
  console.log('- N8N Webhook:', CONFIG.N8N_WEBHOOK_URL);
  console.log('- Evolution API:', CONFIG.EVOLUTION_API_URL);
  console.log('- Instância de teste:', CONFIG.TEST_INSTANCE_NAME);
  console.log('- Profissional de teste:', CONFIG.TEST_PROFESSIONAL_NAME);
  
  const results = {
    create: false,
    events: false,
    update: false,
    delete: false,
    fallback: false
  };

  // Executar testes sequencialmente
  results.create = await testCreateInstance();
  
  if (results.create) {
    results.events = await testConnectionEvents();
    results.update = await testUpdateInstance();
  }
  
  results.fallback = await testFallbackSystem();
  results.delete = await testDeleteInstance();

  // Relatório final
  console.log('\n📊 === RELATÓRIO FINAL DOS TESTES ===');
  console.log('✅ Criar instância:', results.create ? 'PASSOU' : 'FALHOU');
  console.log('✅ Eventos de conexão:', results.events ? 'PASSOU' : 'FALHOU');
  console.log('✅ Atualizar instância:', results.update ? 'PASSOU' : 'FALHOU');
  console.log('✅ Deletar instância:', results.delete ? 'PASSOU' : 'FALHOU');
  console.log('✅ Sistema de fallback:', results.fallback ? 'PASSOU' : 'FALHOU');
  
  const totalTests = Object.keys(results).length;
  const passedTests = Object.values(results).filter(Boolean).length;
  
  console.log(`\n🎯 Resultado: ${passedTests}/${totalTests} testes passaram`);
  
  if (passedTests === totalTests) {
    console.log('🎉 Todos os testes passaram! O workflow está funcionando corretamente.');
    process.exit(0);
  } else {
    console.log('⚠️ Alguns testes falharam. Verifique os logs acima para mais detalhes.');
    process.exit(1);
  }
}

// Executar testes se o script for chamado diretamente
if (require.main === module) {
  runTests().catch(error => {
    console.error('💥 Erro fatal nos testes:', error);
    process.exit(1);
  });
}

module.exports = {
  runTests,
  testCreateInstance,
  testConnectionEvents,
  testUpdateInstance,
  testDeleteInstance,
  testFallbackSystem,
  CONFIG
};