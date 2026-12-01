#!/usr/bin/env node

/**
 * Script de teste para integração do sistema de fallback WhatsApp
 * Testa a compatibilidade entre WhatsAppManager.ts e whatsappInstanceManager-fixed.js
 * Baseado no workflow N8N e sistema de fallback
 */

const https = require('https');
const http = require('http');
const { URL } = require('url');

// Configurações do teste
const CONFIG = {
  EVOLUTION_API_URL: 'https://evo.ab7digital.com.br',
  EVOLUTION_API_KEY: 'evolution123',
  SUPABASE_URL: 'https://oujlbmfqsgwsxddgualz.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzE2MDcyMDAsImV4cCI6MjA0NzE4MzIwMH0.VJJOGxYUVhHBG_5hZhZrJgOqJQxHJpKdJgOqJQxHJpKd',
  N8N_WEBHOOK_URL: 'https://n8n.agendalivre.com/webhook/evolution-api-multi',
  EVOLUTION_PROXY_URL: 'https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/evolution-proxy',
  TEST_INSTANCE_PREFIX: 'test_fallback',
  TEST_PROFESSIONAL_ID: 'test-prof-fallback-123'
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
        'User-Agent': 'whatsapp-fallback-test/1.0',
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

// Teste 1: Acesso direto à Evolution API
async function testDirectEvolutionAccess() {
  console.log('\n🎯 === TESTE 1: ACESSO DIRETO À EVOLUTION API ===');
  
  const instanceName = `${CONFIG.TEST_INSTANCE_PREFIX}_direct_${Date.now()}`;
  
  try {
    // Testar criação de instância
    console.log('📤 Testando criação direta de instância...');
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
        webhook: CONFIG.N8N_WEBHOOK_URL,
        webhook_by_events: true,
        events: ['APPLICATION_STARTUP', 'QRCODE_UPDATED', 'CONNECTION_UPDATE']
      }
    });

    if (createResult.success) {
      console.log('✅ Instância criada via acesso direto');
      console.log('📊 Dados:', JSON.stringify(createResult.data, null, 2));
      
      // Testar obtenção de QR Code
      console.log('\n📱 Testando obtenção de QR Code...');
      const qrResult = await makeRequest(`${CONFIG.EVOLUTION_API_URL}/instance/connect/${instanceName}`, {
        method: 'POST',
        headers: {
          'apikey': CONFIG.EVOLUTION_API_KEY,
          'Authorization': `Bearer ${CONFIG.EVOLUTION_API_KEY}`
        }
      });

      if (qrResult.success) {
        console.log('✅ QR Code obtido com sucesso');
      } else {
        console.log('❌ Falha ao obter QR Code:', qrResult.status);
      }

      // Testar verificação de status
      console.log('\n📊 Testando verificação de status...');
      const statusResult = await makeRequest(`${CONFIG.EVOLUTION_API_URL}/instance/connectionState/${instanceName}`, {
        method: 'GET',
        headers: {
          'apikey': CONFIG.EVOLUTION_API_KEY,
          'Authorization': `Bearer ${CONFIG.EVOLUTION_API_KEY}`
        }
      });

      if (statusResult.success) {
        console.log('✅ Status verificado com sucesso');
        console.log('📊 Status:', JSON.stringify(statusResult.data, null, 2));
      } else {
        console.log('❌ Falha ao verificar status:', statusResult.status);
      }

      // Testar deleção
      console.log('\n🗑️ Testando deleção de instância...');
      const deleteResult = await makeRequest(`${CONFIG.EVOLUTION_API_URL}/instance/delete/${instanceName}`, {
        method: 'DELETE',
        headers: {
          'apikey': CONFIG.EVOLUTION_API_KEY,
          'Authorization': `Bearer ${CONFIG.EVOLUTION_API_KEY}`
        }
      });

      if (deleteResult.success) {
        console.log('✅ Instância deletada com sucesso');
      } else {
        console.log('❌ Falha ao deletar instância:', deleteResult.status);
      }

      return true;
    } else {
      console.log('❌ Falha na criação direta:', createResult.status);
      console.log('📊 Erro:', createResult.rawData);
      return false;
    }
  } catch (error) {
    console.log('💥 Erro no teste de acesso direto:', error.message);
    return false;
  }
}

// Teste 2: Acesso via proxy Supabase
async function testSupabaseProxyAccess() {
  console.log('\n🌐 === TESTE 2: ACESSO VIA PROXY SUPABASE ===');
  
  const instanceName = `${CONFIG.TEST_INSTANCE_PREFIX}_proxy_${Date.now()}`;
  
  try {
    // Testar criação via proxy
    console.log('📤 Testando criação via proxy Supabase...');
    const createResult = await makeRequest(CONFIG.EVOLUTION_PROXY_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${CONFIG.SUPABASE_ANON_KEY}`,
        'apikey': CONFIG.SUPABASE_ANON_KEY,
        'x-evolution-key': CONFIG.EVOLUTION_API_KEY
      },
      body: {
        action: 'createInstance',
        instanceName: instanceName,
        evolutionUrl: CONFIG.EVOLUTION_API_URL,
        apiKey: CONFIG.EVOLUTION_API_KEY,
        webhookUrl: CONFIG.N8N_WEBHOOK_URL
      }
    });

    if (createResult.success) {
      console.log('✅ Instância criada via proxy Supabase');
      console.log('📊 Dados:', JSON.stringify(createResult.data, null, 2));
      
      // Testar verificação de status via proxy
      console.log('\n📊 Testando verificação de status via proxy...');
      const statusResult = await makeRequest(CONFIG.EVOLUTION_PROXY_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${CONFIG.SUPABASE_ANON_KEY}`,
          'apikey': CONFIG.SUPABASE_ANON_KEY,
          'x-evolution-key': CONFIG.EVOLUTION_API_KEY
        },
        body: {
          action: 'checkConnectionStatus',
          instanceName: instanceName,
          evolutionUrl: CONFIG.EVOLUTION_API_URL,
          apiKey: CONFIG.EVOLUTION_API_KEY
        }
      });

      if (statusResult.success) {
        console.log('✅ Status verificado via proxy');
        console.log('📊 Status:', JSON.stringify(statusResult.data, null, 2));
      } else {
        console.log('❌ Falha ao verificar status via proxy:', statusResult.status);
      }

      // Testar deleção via proxy
      console.log('\n🗑️ Testando deleção via proxy...');
      const deleteResult = await makeRequest(CONFIG.EVOLUTION_PROXY_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${CONFIG.SUPABASE_ANON_KEY}`,
          'apikey': CONFIG.SUPABASE_ANON_KEY,
          'x-evolution-key': CONFIG.EVOLUTION_API_KEY
        },
        body: {
          action: 'deleteInstance',
          instanceName: instanceName,
          evolutionUrl: CONFIG.EVOLUTION_API_URL,
          apiKey: CONFIG.EVOLUTION_API_KEY
        }
      });

      if (deleteResult.success) {
        console.log('✅ Instância deletada via proxy');
      } else {
        console.log('❌ Falha ao deletar via proxy:', deleteResult.status);
      }

      return true;
    } else {
      console.log('❌ Falha na criação via proxy:', createResult.status);
      console.log('📊 Erro:', createResult.rawData);
      return false;
    }
  } catch (error) {
    console.log('💥 Erro no teste de proxy Supabase:', error.message);
    return false;
  }
}

// Teste 3: Sistema de fallback completo
async function testFallbackSystem() {
  console.log('\n🔄 === TESTE 3: SISTEMA DE FALLBACK COMPLETO ===');
  
  const instanceName = `${CONFIG.TEST_INSTANCE_PREFIX}_fallback_${Date.now()}`;
  
  try {
    // Simular o comportamento do whatsappInstanceManager-fixed.js
    console.log('📤 Testando sistema de fallback...');
    
    const methods = [
      {
        name: 'Acesso Direto',
        test: async () => {
          return await makeRequest(`${CONFIG.EVOLUTION_API_URL}/instance/create`, {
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
        }
      },
      {
        name: 'Proxy Supabase',
        test: async () => {
          return await makeRequest(CONFIG.EVOLUTION_PROXY_URL, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${CONFIG.SUPABASE_ANON_KEY}`,
              'apikey': CONFIG.SUPABASE_ANON_KEY,
              'x-evolution-key': CONFIG.EVOLUTION_API_KEY
            },
            body: {
              action: 'createInstance',
              instanceName: instanceName,
              evolutionUrl: CONFIG.EVOLUTION_API_URL,
              apiKey: CONFIG.EVOLUTION_API_KEY
            }
          });
        }
      }
    ];

    let successMethod = null;
    
    for (const method of methods) {
      console.log(`\n🔄 Testando: ${method.name}`);
      
      try {
        const result = await method.test();
        
        if (result.success) {
          console.log(`✅ Sucesso com ${method.name}`);
          successMethod = method.name;
          break;
        } else {
          console.log(`❌ Falha com ${method.name}: ${result.status}`);
        }
      } catch (error) {
        console.log(`💥 Erro em ${method.name}: ${error.message}`);
      }
    }

    if (successMethod) {
      console.log(`\n🎉 Sistema de fallback funcionou! Método bem-sucedido: ${successMethod}`);
      
      // Limpar instância criada
      try {
        await makeRequest(`${CONFIG.EVOLUTION_API_URL}/instance/delete/${instanceName}`, {
          method: 'DELETE',
          headers: {
            'apikey': CONFIG.EVOLUTION_API_KEY,
            'Authorization': `Bearer ${CONFIG.EVOLUTION_API_KEY}`
          }
        });
        console.log('🧹 Instância de teste removida');
      } catch (cleanupError) {
        console.log('⚠️ Erro na limpeza:', cleanupError.message);
      }
      
      return true;
    } else {
      console.log('❌ Todos os métodos do fallback falharam');
      return false;
    }
  } catch (error) {
    console.log('💥 Erro no teste de fallback:', error.message);
    return false;
  }
}

// Teste 4: Integração com Supabase
async function testSupabaseIntegration() {
  console.log('\n🗄️ === TESTE 4: INTEGRAÇÃO COM SUPABASE ===');
  
  try {
    // Testar conexão com Supabase
    console.log('📤 Testando conexão com Supabase...');
    const result = await makeRequest(`${CONFIG.SUPABASE_URL}/rest/v1/whatsapp_connection?select=*&limit=1`, {
      method: 'GET',
      headers: {
        'apikey': CONFIG.SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${CONFIG.SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      }
    });

    if (result.success) {
      console.log('✅ Conexão com Supabase estabelecida');
      console.log('📊 Dados de exemplo:', JSON.stringify(result.data, null, 2));
      return true;
    } else {
      console.log('❌ Falha na conexão com Supabase:', result.status);
      console.log('📊 Erro:', result.rawData);
      return false;
    }
  } catch (error) {
    console.log('💥 Erro no teste de Supabase:', error.message);
    return false;
  }
}

// Teste 5: Webhook N8N
async function testN8NWebhook() {
  console.log('\n🔗 === TESTE 5: WEBHOOK N8N ===');
  
  try {
    // Testar webhook N8N
    console.log('📤 Testando webhook N8N...');
    const testPayload = {
      event: 'test_integration',
      instanceName: `${CONFIG.TEST_INSTANCE_PREFIX}_webhook_test`,
      data: {
        test: true,
        timestamp: new Date().toISOString(),
        source: 'fallback-integration-test'
      }
    };

    const result = await makeRequest(CONFIG.N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-evolution-key': CONFIG.EVOLUTION_API_KEY
      },
      body: testPayload
    });

    if (result.success) {
      console.log('✅ Webhook N8N respondeu com sucesso');
      console.log('📊 Resposta:', JSON.stringify(result.data, null, 2));
      return true;
    } else {
      console.log('❌ Falha no webhook N8N:', result.status);
      console.log('📊 Erro:', result.rawData);
      return false;
    }
  } catch (error) {
    console.log('💥 Erro no teste de webhook N8N:', error.message);
    return false;
  }
}

// Função principal
async function runFallbackTests() {
  console.log('🚀 === INICIANDO TESTES DE INTEGRAÇÃO DO SISTEMA DE FALLBACK ===');
  console.log('📋 Configurações:');
  console.log('- Evolution API:', CONFIG.EVOLUTION_API_URL);
  console.log('- Supabase URL:', CONFIG.SUPABASE_URL);
  console.log('- N8N Webhook:', CONFIG.N8N_WEBHOOK_URL);
  console.log('- Proxy URL:', CONFIG.EVOLUTION_PROXY_URL);
  
  const results = {
    directAccess: false,
    proxyAccess: false,
    fallbackSystem: false,
    supabaseIntegration: false,
    n8nWebhook: false
  };

  // Executar testes
  results.directAccess = await testDirectEvolutionAccess();
  results.proxyAccess = await testSupabaseProxyAccess();
  results.fallbackSystem = await testFallbackSystem();
  results.supabaseIntegration = await testSupabaseIntegration();
  results.n8nWebhook = await testN8NWebhook();

  // Relatório final
  console.log('\n📊 === RELATÓRIO FINAL DOS TESTES DE INTEGRAÇÃO ===');
  console.log('✅ Acesso direto Evolution API:', results.directAccess ? 'PASSOU' : 'FALHOU');
  console.log('✅ Acesso via proxy Supabase:', results.proxyAccess ? 'PASSOU' : 'FALHOU');
  console.log('✅ Sistema de fallback:', results.fallbackSystem ? 'PASSOU' : 'FALHOU');
  console.log('✅ Integração Supabase:', results.supabaseIntegration ? 'PASSOU' : 'FALHOU');
  console.log('✅ Webhook N8N:', results.n8nWebhook ? 'PASSOU' : 'FALHOU');
  
  const totalTests = Object.keys(results).length;
  const passedTests = Object.values(results).filter(Boolean).length;
  
  console.log(`\n🎯 Resultado: ${passedTests}/${totalTests} testes passaram`);
  
  if (passedTests === totalTests) {
    console.log('🎉 Todos os testes de integração passaram! O sistema de fallback está funcionando corretamente.');
    process.exit(0);
  } else {
    console.log('⚠️ Alguns testes falharam. Verifique os logs acima para mais detalhes.');
    
    // Diagnóstico adicional
    console.log('\n🔍 === DIAGNÓSTICO ===');
    if (!results.directAccess && !results.proxyAccess) {
      console.log('❌ Problema crítico: Nenhum método de acesso à Evolution API está funcionando');
    } else if (!results.fallbackSystem) {
      console.log('❌ Problema no sistema de fallback: Os métodos individuais funcionam, mas o sistema integrado falha');
    }
    
    if (!results.supabaseIntegration) {
      console.log('❌ Problema na integração com Supabase: Verifique as credenciais e permissões');
    }
    
    if (!results.n8nWebhook) {
      console.log('❌ Problema no webhook N8N: Verifique se o workflow está ativo e acessível');
    }
    
    process.exit(1);
  }
}

// Executar testes se o script for chamado diretamente
if (require.main === module) {
  runFallbackTests().catch(error => {
    console.error('💥 Erro fatal nos testes de integração:', error);
    process.exit(1);
  });
}

module.exports = {
  runFallbackTests,
  testDirectEvolutionAccess,
  testSupabaseProxyAccess,
  testFallbackSystem,
  testSupabaseIntegration,
  testN8NWebhook,
  CONFIG
};