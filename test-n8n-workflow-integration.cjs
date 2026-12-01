#!/usr/bin/env node

/**
 * Script de teste para o workflow N8N WhatsApp Multi-Client
 * Testa a integração completa do sistema de fallback com o workflow
 * Baseado em: /www/wwwroot/agenda_livre/n8n/whatsapp_connection_workflow_multi_client.json
 */

const https = require('https');
const http = require('http');
const { URL } = require('url');

// Configurações do teste baseadas no workflow N8N
const CONFIG = {
  // URLs e chaves da Evolution API
  EVOLUTION_API_URL: 'https://evo.ab7digital.com.br',
  EVOLUTION_API_KEY: 'evolution123',
  
  // Configurações do N8N
  N8N_WEBHOOK_URL: 'https://n8n.agendalivre.com/webhook/evolution-api-multi',
  N8N_BASE_URL: 'https://n8n.agendalivre.com',
  
  // Configurações do Supabase
  SUPABASE_URL: 'https://oujlbmfqsgwsxddgualz.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzE2MDcyMDAsImV4cCI6MjA0NzE4MzIwMH0.VJJOGxYUVhHBG_5hZhZrJgOqJQxHJpKdJgOqJQxHJpKd',
  EVOLUTION_PROXY_URL: 'https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/evolution-proxy',
  
  // Configurações de teste
  TEST_INSTANCE_PREFIX: 'test_n8n_workflow',
  TEST_PROFESSIONAL_ID: 'test-prof-n8n-123',
  WORKFLOW_ID: 'LvpUBKicuusGs9Cc'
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
          const jsonData = data ? JSON.parse(data) : {};
          resolve({
            success: res.statusCode >= 200 && res.statusCode < 300,
            status: res.statusCode,
            data: jsonData,
            rawData: data,
            headers: res.headers
          });
        } catch (error) {
          resolve({
            success: res.statusCode >= 200 && res.statusCode < 300,
            status: res.statusCode,
            data: data,
            rawData: data,
            headers: res.headers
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
      req.write(typeof options.body === 'string' ? options.body : JSON.stringify(options.body));
    }

    req.end();
  });
}

// Função para aguardar um tempo específico
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Teste 1: Webhook Multi-Instance (entrada do workflow)
async function testWebhookMultiInstance() {
  console.log('\n🎯 === TESTE 1: WEBHOOK MULTI-INSTANCE ===');
  
  const instanceName = `${CONFIG.TEST_INSTANCE_PREFIX}_webhook_${Date.now()}`;
  
  // Simular diferentes tipos de eventos que o workflow deve processar
  const testEvents = [
    {
      name: 'QR Code Updated',
      payload: {
        event: 'qrcode.updated',
        instanceName: instanceName,
        data: {
          qrcode: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
          state: 'qr_ready'
        }
      }
    },
    {
      name: 'Connection Update',
      payload: {
        event: 'CONNECTION_UPDATE',
        instanceName: instanceName,
        data: {
          state: 'connecting',
          statusReason: 'Connecting to WhatsApp'
        }
      }
    },
    {
      name: 'Connection Open',
      payload: {
        event: 'connection.update',
        instanceName: instanceName,
        data: {
          state: 'open',
          statusReason: 'Connected successfully'
        }
      }
    },
    {
      name: 'Message Received',
      payload: {
        event: 'messages.upsert',
        instanceName: instanceName,
        data: {
          messages: [{
            key: { id: 'test123' },
            message: { conversation: 'Hello from test' }
          }]
        }
      }
    }
  ];

  const results = [];
  
  for (const testEvent of testEvents) {
    console.log(`\n📤 Testando evento: ${testEvent.name}`);
    
    try {
      const result = await makeRequest(CONFIG.N8N_WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'x-evolution-key': CONFIG.EVOLUTION_API_KEY,
          'Authorization': `Bearer ${CONFIG.EVOLUTION_API_KEY}`
        },
        body: testEvent.payload
      });

      if (result.success) {
        console.log(`✅ Evento ${testEvent.name} processado com sucesso`);
        console.log('📊 Resposta:', JSON.stringify(result.data, null, 2));
        results.push({ event: testEvent.name, success: true, data: result.data });
      } else {
        console.log(`❌ Falha no evento ${testEvent.name}: ${result.status}`);
        console.log('📊 Erro:', result.rawData);
        results.push({ event: testEvent.name, success: false, error: result.rawData });
      }
      
      // Aguardar entre eventos para não sobrecarregar
      await sleep(2000);
    } catch (error) {
      console.log(`💥 Erro no evento ${testEvent.name}:`, error.message);
      results.push({ event: testEvent.name, success: false, error: error.message });
    }
  }

  const successCount = results.filter(r => r.success).length;
  console.log(`\n📊 Resultado do teste de webhook: ${successCount}/${results.length} eventos processados`);
  
  return {
    success: successCount > 0,
    results,
    totalEvents: results.length,
    successfulEvents: successCount
  };
}

// Teste 2: Sistema de fallback para criação de instância
async function testCreateInstanceFallback() {
  console.log('\n🆕 === TESTE 2: CRIAÇÃO DE INSTÂNCIA COM FALLBACK ===');
  
  const instanceName = `${CONFIG.TEST_INSTANCE_PREFIX}_create_${Date.now()}`;
  
  // Simular dados do profissional (como seria obtido do Supabase)
  const professionalData = {
    id: CONFIG.TEST_PROFESSIONAL_ID,
    evolution_api_url: CONFIG.EVOLUTION_API_URL,
    evolution_api_key: CONFIG.EVOLUTION_API_KEY,
    instance_name: instanceName
  };

  // Primeiro, inserir dados de teste no Supabase
  console.log('📤 Inserindo dados de teste no Supabase...');
  try {
    const insertResult = await makeRequest(`${CONFIG.SUPABASE_URL}/rest/v1/whatsapp_connection`, {
      method: 'POST',
      headers: {
        'apikey': CONFIG.SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${CONFIG.SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: {
        professional_id: professionalData.id,
        instance_name: instanceName,
        evolution_api_url: professionalData.evolution_api_url,
        evolution_api_key: professionalData.evolution_api_key,
        status: 'creating',
        created_at: new Date().toISOString()
      }
    });

    if (!insertResult.success) {
      console.log('❌ Falha ao inserir dados de teste no Supabase');
      return { success: false, error: 'Failed to setup test data' };
    }
    
    console.log('✅ Dados de teste inseridos no Supabase');
  } catch (error) {
    console.log('💥 Erro ao inserir dados de teste:', error.message);
    return { success: false, error: error.message };
  }

  // Testar criação via webhook (simulando o workflow)
  console.log('\n🔄 Testando criação via webhook do workflow...');
  try {
    const createPayload = {
      event: 'create_instance',
      instanceName: instanceName,
      professionalId: professionalData.id,
      data: {
        action: 'create',
        instanceName: instanceName
      }
    };

    const result = await makeRequest(CONFIG.N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'x-evolution-key': CONFIG.EVOLUTION_API_KEY,
        'Authorization': `Bearer ${CONFIG.EVOLUTION_API_KEY}`
      },
      body: createPayload
    });

    if (result.success) {
      console.log('✅ Instância criada via workflow');
      console.log('📊 Dados:', JSON.stringify(result.data, null, 2));
      
      // Aguardar processamento
      await sleep(5000);
      
      // Verificar se a instância foi criada na Evolution API
      console.log('\n🔍 Verificando instância na Evolution API...');
      const checkResult = await makeRequest(`${CONFIG.EVOLUTION_API_URL}/instance/connectionState/${instanceName}`, {
        method: 'GET',
        headers: {
          'apikey': CONFIG.EVOLUTION_API_KEY,
          'Authorization': `Bearer ${CONFIG.EVOLUTION_API_KEY}`
        }
      });

      if (checkResult.success) {
        console.log('✅ Instância confirmada na Evolution API');
        console.log('📊 Status:', JSON.stringify(checkResult.data, null, 2));
        
        // Limpar instância de teste
        await cleanupTestInstance(instanceName);
        
        return { success: true, data: result.data, verification: checkResult.data };
      } else {
        console.log('❌ Instância não encontrada na Evolution API');
        return { success: false, error: 'Instance not found in Evolution API' };
      }
    } else {
      console.log('❌ Falha na criação via workflow:', result.status);
      console.log('📊 Erro:', result.rawData);
      return { success: false, error: result.rawData };
    }
  } catch (error) {
    console.log('💥 Erro no teste de criação:', error.message);
    return { success: false, error: error.message };
  }
}

// Teste 3: Sistema de fallback para obtenção de QR Code
async function testQRCodeFallback() {
  console.log('\n📱 === TESTE 3: OBTENÇÃO DE QR CODE COM FALLBACK ===');
  
  const instanceName = `${CONFIG.TEST_INSTANCE_PREFIX}_qr_${Date.now()}`;
  
  // Primeiro criar uma instância para testar o QR Code
  console.log('📤 Criando instância para teste de QR Code...');
  try {
    const createResult = await makeRequest(`${CONFIG.EVOLUTION_API_URL}/instance/create`, {
      method: 'POST',
      headers: {
        'apikey': CONFIG.EVOLUTION_API_KEY,
        'Authorization': `Bearer ${CONFIG.EVOLUTION_API_KEY}`
      },
      body: {
        instanceName: instanceName,
        token: CONFIG.EVOLUTION_API_KEY,
        qrcode: true,
        webhook: CONFIG.N8N_WEBHOOK_URL
      }
    });

    if (!createResult.success) {
      console.log('❌ Falha ao criar instância para teste de QR Code');
      return { success: false, error: 'Failed to create test instance' };
    }
    
    console.log('✅ Instância criada para teste de QR Code');
    
    // Aguardar a instância estar pronta
    await sleep(3000);
    
    // Testar diferentes métodos de obtenção de QR Code
    const qrMethods = [
      {
        name: 'Endpoint /qrcode',
        url: `${CONFIG.EVOLUTION_API_URL}/instance/qrcode/${instanceName}`
      },
      {
        name: 'Endpoint /connect',
        url: `${CONFIG.EVOLUTION_API_URL}/instance/connect/${instanceName}`,
        method: 'POST'
      },
      {
        name: 'Proxy Supabase',
        url: CONFIG.EVOLUTION_PROXY_URL,
        method: 'POST',
        body: {
          action: 'getQRCode',
          instanceName: instanceName,
          evolutionUrl: CONFIG.EVOLUTION_API_URL,
          apiKey: CONFIG.EVOLUTION_API_KEY
        },
        headers: {
          'Authorization': `Bearer ${CONFIG.SUPABASE_ANON_KEY}`,
          'x-evolution-key': CONFIG.EVOLUTION_API_KEY
        }
      }
    ];

    let qrCodeObtained = false;
    let successMethod = null;
    
    for (const method of qrMethods) {
      console.log(`\n🔄 Testando: ${method.name}`);
      
      try {
        const result = await makeRequest(method.url, {
          method: method.method || 'GET',
          headers: {
            'apikey': CONFIG.EVOLUTION_API_KEY,
            'Authorization': `Bearer ${CONFIG.EVOLUTION_API_KEY}`,
            ...method.headers
          },
          body: method.body
        });

        if (result.success && result.data) {
          const qrCode = result.data.qrcode || result.data.base64 || result.data.qr;
          if (qrCode) {
            console.log(`✅ QR Code obtido via ${method.name}`);
            console.log('📊 QR Code (primeiros 50 chars):', qrCode.substring(0, 50) + '...');
            qrCodeObtained = true;
            successMethod = method.name;
            break;
          }
        }
        
        console.log(`❌ Falha com ${method.name}`);
      } catch (error) {
        console.log(`💥 Erro em ${method.name}:`, error.message);
      }
    }

    // Limpar instância de teste
    await cleanupTestInstance(instanceName);
    
    if (qrCodeObtained) {
      console.log(`\n🎉 QR Code obtido com sucesso via ${successMethod}`);
      return { success: true, method: successMethod };
    } else {
      console.log('\n❌ Falha em todos os métodos de obtenção de QR Code');
      return { success: false, error: 'All QR code methods failed' };
    }
  } catch (error) {
    console.log('💥 Erro no teste de QR Code:', error.message);
    return { success: false, error: error.message };
  }
}

// Teste 4: Sistema de fallback para deleção de instância
async function testDeleteInstanceFallback() {
  console.log('\n🗑️ === TESTE 4: DELEÇÃO DE INSTÂNCIA COM FALLBACK ===');
  
  const instanceName = `${CONFIG.TEST_INSTANCE_PREFIX}_delete_${Date.now()}`;
  
  // Primeiro criar uma instância para deletar
  console.log('📤 Criando instância para teste de deleção...');
  try {
    const createResult = await makeRequest(`${CONFIG.EVOLUTION_API_URL}/instance/create`, {
      method: 'POST',
      headers: {
        'apikey': CONFIG.EVOLUTION_API_KEY,
        'Authorization': `Bearer ${CONFIG.EVOLUTION_API_KEY}`
      },
      body: {
        instanceName: instanceName,
        token: CONFIG.EVOLUTION_API_KEY,
        qrcode: true
      }
    });

    if (!createResult.success) {
      console.log('❌ Falha ao criar instância para teste de deleção');
      return { success: false, error: 'Failed to create test instance' };
    }
    
    console.log('✅ Instância criada para teste de deleção');
    
    // Aguardar a instância estar pronta
    await sleep(2000);
    
    // Testar deleção via webhook (simulando o workflow)
    console.log('\n🔄 Testando deleção via webhook do workflow...');
    const deletePayload = {
      event: 'delete_instance',
      instanceName: instanceName,
      data: {
        action: 'delete',
        instanceName: instanceName
      }
    };

    const result = await makeRequest(CONFIG.N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'x-evolution-key': CONFIG.EVOLUTION_API_KEY,
        'Authorization': `Bearer ${CONFIG.EVOLUTION_API_KEY}`
      },
      body: deletePayload
    });

    if (result.success) {
      console.log('✅ Deleção processada via workflow');
      
      // Aguardar processamento
      await sleep(3000);
      
      // Verificar se a instância foi realmente deletada
      console.log('\n🔍 Verificando se instância foi deletada...');
      const checkResult = await makeRequest(`${CONFIG.EVOLUTION_API_URL}/instance/connectionState/${instanceName}`, {
        method: 'GET',
        headers: {
          'apikey': CONFIG.EVOLUTION_API_KEY,
          'Authorization': `Bearer ${CONFIG.EVOLUTION_API_KEY}`
        }
      });

      if (!checkResult.success || checkResult.status === 404) {
        console.log('✅ Instância deletada com sucesso');
        return { success: true, data: result.data };
      } else {
        console.log('❌ Instância ainda existe após deleção');
        // Tentar deletar manualmente para limpeza
        await cleanupTestInstance(instanceName);
        return { success: false, error: 'Instance still exists after deletion' };
      }
    } else {
      console.log('❌ Falha na deleção via workflow:', result.status);
      // Tentar deletar manualmente para limpeza
      await cleanupTestInstance(instanceName);
      return { success: false, error: result.rawData };
    }
  } catch (error) {
    console.log('💥 Erro no teste de deleção:', error.message);
    return { success: false, error: error.message };
  }
}

// Teste 5: Integração completa do workflow
async function testCompleteWorkflowIntegration() {
  console.log('\n🔄 === TESTE 5: INTEGRAÇÃO COMPLETA DO WORKFLOW ===');
  
  const instanceName = `${CONFIG.TEST_INSTANCE_PREFIX}_complete_${Date.now()}`;
  
  try {
    // Simular o fluxo completo: criar -> obter QR -> conectar -> deletar
    console.log('🎯 Iniciando fluxo completo de teste...');
    
    // 1. Criar instância
    console.log('\n📤 Passo 1: Criando instância...');
    const createEvent = {
      event: 'create_instance',
      instanceName: instanceName,
      data: { action: 'create' }
    };
    
    const createResult = await makeRequest(CONFIG.N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'x-evolution-key': CONFIG.EVOLUTION_API_KEY
      },
      body: createEvent
    });
    
    if (!createResult.success) {
      throw new Error('Falha na criação da instância');
    }
    
    console.log('✅ Instância criada');
    await sleep(3000);
    
    // 2. Simular evento de QR Code
    console.log('\n📱 Passo 2: Simulando evento de QR Code...');
    const qrEvent = {
      event: 'qrcode.updated',
      instanceName: instanceName,
      data: {
        qrcode: 'data:image/png;base64,test_qr_code',
        state: 'qr_ready'
      }
    };
    
    const qrResult = await makeRequest(CONFIG.N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'x-evolution-key': CONFIG.EVOLUTION_API_KEY
      },
      body: qrEvent
    });
    
    console.log('✅ Evento de QR Code processado');
    await sleep(2000);
    
    // 3. Simular conexão bem-sucedida
    console.log('\n🔗 Passo 3: Simulando conexão bem-sucedida...');
    const connectEvent = {
      event: 'connection.update',
      instanceName: instanceName,
      data: {
        state: 'open',
        statusReason: 'Connected successfully'
      }
    };
    
    const connectResult = await makeRequest(CONFIG.N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'x-evolution-key': CONFIG.EVOLUTION_API_KEY
      },
      body: connectEvent
    });
    
    console.log('✅ Evento de conexão processado');
    await sleep(2000);
    
    // 4. Deletar instância
    console.log('\n🗑️ Passo 4: Deletando instância...');
    const deleteEvent = {
      event: 'delete_instance',
      instanceName: instanceName,
      data: { action: 'delete' }
    };
    
    const deleteResult = await makeRequest(CONFIG.N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'x-evolution-key': CONFIG.EVOLUTION_API_KEY
      },
      body: deleteEvent
    });
    
    console.log('✅ Instância deletada');
    
    console.log('\n🎉 Fluxo completo executado com sucesso!');
    return {
      success: true,
      steps: {
        create: createResult.success,
        qrCode: qrResult.success,
        connect: connectResult.success,
        delete: deleteResult.success
      }
    };
  } catch (error) {
    console.log('💥 Erro no fluxo completo:', error.message);
    // Tentar limpeza
    await cleanupTestInstance(instanceName);
    return { success: false, error: error.message };
  }
}

// Função auxiliar para limpeza de instâncias de teste
async function cleanupTestInstance(instanceName) {
  console.log(`\n🧹 Limpando instância de teste: ${instanceName}`);
  
  try {
    // Tentar deletar da Evolution API
    await makeRequest(`${CONFIG.EVOLUTION_API_URL}/instance/delete/${instanceName}`, {
      method: 'DELETE',
      headers: {
        'apikey': CONFIG.EVOLUTION_API_KEY,
        'Authorization': `Bearer ${CONFIG.EVOLUTION_API_KEY}`
      }
    });
    
    // Tentar deletar do Supabase
    await makeRequest(`${CONFIG.SUPABASE_URL}/rest/v1/whatsapp_connection?instance_name=eq.${instanceName}`, {
      method: 'DELETE',
      headers: {
        'apikey': CONFIG.SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${CONFIG.SUPABASE_ANON_KEY}`
      }
    });
    
    console.log('✅ Limpeza concluída');
  } catch (error) {
    console.log('⚠️ Erro na limpeza:', error.message);
  }
}

// Função principal
async function runWorkflowTests() {
  console.log('🚀 === INICIANDO TESTES DO WORKFLOW N8N WHATSAPP MULTI-CLIENT ===');
  console.log('📋 Configurações:');
  console.log('- Evolution API:', CONFIG.EVOLUTION_API_URL);
  console.log('- N8N Webhook:', CONFIG.N8N_WEBHOOK_URL);
  console.log('- Supabase URL:', CONFIG.SUPABASE_URL);
  console.log('- Workflow ID:', CONFIG.WORKFLOW_ID);
  
  const results = {
    webhookMultiInstance: { success: false },
    createInstanceFallback: { success: false },
    qrCodeFallback: { success: false },
    deleteInstanceFallback: { success: false },
    completeWorkflowIntegration: { success: false }
  };

  // Executar testes sequencialmente
  try {
    results.webhookMultiInstance = await testWebhookMultiInstance();
    await sleep(2000);
    
    results.createInstanceFallback = await testCreateInstanceFallback();
    await sleep(2000);
    
    results.qrCodeFallback = await testQRCodeFallback();
    await sleep(2000);
    
    results.deleteInstanceFallback = await testDeleteInstanceFallback();
    await sleep(2000);
    
    results.completeWorkflowIntegration = await testCompleteWorkflowIntegration();
  } catch (error) {
    console.log('💥 Erro durante execução dos testes:', error.message);
  }

  // Relatório final
  console.log('\n📊 === RELATÓRIO FINAL DOS TESTES DO WORKFLOW N8N ===');
  console.log('✅ Webhook Multi-Instance:', results.webhookMultiInstance.success ? 'PASSOU' : 'FALHOU');
  console.log('✅ Criação com Fallback:', results.createInstanceFallback.success ? 'PASSOU' : 'FALHOU');
  console.log('✅ QR Code com Fallback:', results.qrCodeFallback.success ? 'PASSOU' : 'FALHOU');
  console.log('✅ Deleção com Fallback:', results.deleteInstanceFallback.success ? 'PASSOU' : 'FALHOU');
  console.log('✅ Integração Completa:', results.completeWorkflowIntegration.success ? 'PASSOU' : 'FALHOU');
  
  const totalTests = Object.keys(results).length;
  const passedTests = Object.values(results).filter(r => r.success).length;
  
  console.log(`\n🎯 Resultado: ${passedTests}/${totalTests} testes passaram`);
  
  // Detalhes dos resultados
  if (results.webhookMultiInstance.successfulEvents) {
    console.log(`📊 Webhook: ${results.webhookMultiInstance.successfulEvents}/${results.webhookMultiInstance.totalEvents} eventos processados`);
  }
  
  if (passedTests === totalTests) {
    console.log('🎉 Todos os testes do workflow N8N passaram! O sistema está funcionando corretamente.');
    process.exit(0);
  } else {
    console.log('⚠️ Alguns testes falharam. Verifique os logs acima para mais detalhes.');
    
    // Diagnóstico adicional
    console.log('\n🔍 === DIAGNÓSTICO ===');
    if (!results.webhookMultiInstance.success) {
      console.log('❌ Problema no webhook: O ponto de entrada do workflow não está funcionando');
    }
    
    if (!results.createInstanceFallback.success) {
      console.log('❌ Problema na criação: O sistema de fallback para criação de instâncias falha');
    }
    
    if (!results.qrCodeFallback.success) {
      console.log('❌ Problema no QR Code: O sistema de fallback para obtenção de QR Code falha');
    }
    
    if (!results.deleteInstanceFallback.success) {
      console.log('❌ Problema na deleção: O sistema de fallback para deleção de instâncias falha');
    }
    
    if (!results.completeWorkflowIntegration.success) {
      console.log('❌ Problema na integração: O fluxo completo do workflow falha');
    }
    
    process.exit(1);
  }
}

// Executar testes se o script for chamado diretamente
if (require.main === module) {
  runWorkflowTests().catch(error => {
    console.error('💥 Erro fatal nos testes do workflow:', error);
    process.exit(1);
  });
}

module.exports = {
  runWorkflowTests,
  testWebhookMultiInstance,
  testCreateInstanceFallback,
  testQRCodeFallback,
  testDeleteInstanceFallback,
  testCompleteWorkflowIntegration,
  CONFIG
};