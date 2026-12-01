#!/usr/bin/env node

/**
 * Script específico para testar o workflow N8N WhatsApp Multi-Client
 * Baseado no arquivo: /www/wwwroot/agenda_livre/n8n/whatsapp_connection_workflow_multi_client.json
 * 
 * Este script simula as operações do workflow N8N:
 * - Webhook multi-client
 * - Sistema de fallback (Evolution API -> Proxy Supabase -> Webhook N8N)
 * - Operações CRUD de instâncias WhatsApp
 * - Integração com Supabase
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

// Configurações baseadas no workflow N8N
const CONFIG = {
  // URLs do workflow (ajustar conforme necessário)
  N8N_WEBHOOK_URL: process.env.N8N_WEBHOOK_URL || 'https://n8n.yourdomain.com/webhook/whatsapp-multi-client',
  N8N_FALLBACK_URL: process.env.N8N_FALLBACK_URL || 'https://n8n.yourdomain.com/webhook/whatsapp-fallback',
  
  // Evolution API
  EVOLUTION_API_URL: process.env.EVOLUTION_API_URL || 'https://evolution.yourdomain.com',
  EVOLUTION_API_KEY: process.env.EVOLUTION_API_KEY || 'your-evolution-api-key',
  
  // Supabase
  SUPABASE_URL: process.env.SUPABASE_URL || 'https://oujlbmfqsgwsxddgualz.supabase.co',
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY || 'your-supabase-anon-key',
  SUPABASE_PROXY_URL: process.env.SUPABASE_PROXY_URL || 'https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/whatsapp-proxy',
  
  // Configurações de teste
  TEST_INSTANCE_NAME: `test_instance_${Date.now()}`,
  TEST_PROFESSIONAL_ID: 'test-professional-123',
  TIMEOUT: 30000,
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY: 2000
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
        'User-Agent': 'N8N-WhatsApp-Test/1.0',
        ...options.headers
      },
      timeout: CONFIG.TIMEOUT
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
          
          // Tentar parsear JSON se possível
          try {
            result.json = JSON.parse(data);
          } catch (e) {
            // Não é JSON, manter como string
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
    
    // Enviar dados se fornecidos
    if (options.body) {
      req.write(typeof options.body === 'string' ? options.body : JSON.stringify(options.body));
    }
    
    req.end();
  });
}

// Função para aguardar
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Função para retry com backoff
async function retryWithBackoff(fn, maxAttempts = CONFIG.RETRY_ATTEMPTS) {
  let lastError;
  
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      console.log(`❌ Tentativa ${attempt}/${maxAttempts} falhou:`, error.message);
      
      if (attempt < maxAttempts) {
        const delay = CONFIG.RETRY_DELAY * attempt; // Backoff exponencial
        console.log(`⏳ Aguardando ${delay}ms antes da próxima tentativa...`);
        await sleep(delay);
      }
    }
  }
  
  throw lastError;
}

// Classe para simular o workflow N8N
class N8NWorkflowTester {
  constructor() {
    this.testResults = [];
  }
  
  // Adicionar resultado de teste
  addTestResult(testName, success, data = null, error = null) {
    this.testResults.push({
      testName,
      success,
      data,
      error: error ? error.message : null,
      timestamp: new Date().toISOString()
    });
  }
  
  // Teste 1: Webhook Multi-Client (baseado no nó "Webhook Multi Client")
  async testWebhookMultiClient() {
    console.log('\n🌐 Testando Webhook Multi-Client...');
    
    try {
      const testPayload = {
        action: 'create_instance',
        instanceName: CONFIG.TEST_INSTANCE_NAME,
        professionalId: CONFIG.TEST_PROFESSIONAL_ID,
        clientData: {
          name: 'Test Client',
          phone: '+5511999999999'
        },
        timestamp: new Date().toISOString()
      };
      
      const response = await retryWithBackoff(async () => {
        return await makeRequest(CONFIG.N8N_WEBHOOK_URL, {
          method: 'POST',
          body: testPayload,
          headers: {
            'X-Test-Mode': 'true'
          }
        });
      });
      
      const success = response.statusCode >= 200 && response.statusCode < 300;
      this.addTestResult('Webhook Multi-Client', success, response);
      
      if (success) {
        console.log('✅ Webhook Multi-Client funcionando');
      } else {
        console.log('❌ Webhook Multi-Client falhou:', response.statusCode);
      }
      
      return { success, response };
    } catch (error) {
      console.log('❌ Erro no teste Webhook Multi-Client:', error.message);
      this.addTestResult('Webhook Multi-Client', false, null, error);
      return { success: false, error };
    }
  }
  
  // Teste 2: Sistema de Fallback para Criação de Instância
  async testCreateInstanceFallback() {
    console.log('\n🔄 Testando Criação de Instância com Fallback...');
    
    try {
      // Simular tentativa 1: Evolution API direta
      console.log('📡 Tentativa 1: Evolution API direta');
      let success = false;
      let response = null;
      
      try {
        response = await makeRequest(`${CONFIG.EVOLUTION_API_URL}/instance/create`, {
          method: 'POST',
          headers: {
            'apikey': CONFIG.EVOLUTION_API_KEY
          },
          body: {
            instanceName: CONFIG.TEST_INSTANCE_NAME,
            token: CONFIG.EVOLUTION_API_KEY,
            qrcode: true,
            webhook: CONFIG.N8N_WEBHOOK_URL
          }
        });
        
        success = response.statusCode >= 200 && response.statusCode < 300;
        console.log(success ? '✅ Evolution API direta: OK' : '❌ Evolution API direta: Falhou');
      } catch (error) {
        console.log('❌ Evolution API direta: Erro -', error.message);
      }
      
      // Se falhou, tentar Fallback 1: Proxy Supabase
      if (!success) {
        console.log('📡 Tentativa 2: Proxy Supabase');
        try {
          response = await makeRequest(CONFIG.SUPABASE_PROXY_URL, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${CONFIG.SUPABASE_ANON_KEY}`,
              'Content-Type': 'application/json'
            },
            body: {
              action: 'create_instance',
              instanceName: CONFIG.TEST_INSTANCE_NAME,
              apiKey: CONFIG.EVOLUTION_API_KEY
            }
          });
          
          success = response.statusCode >= 200 && response.statusCode < 300;
          console.log(success ? '✅ Proxy Supabase: OK' : '❌ Proxy Supabase: Falhou');
        } catch (error) {
          console.log('❌ Proxy Supabase: Erro -', error.message);
        }
      }
      
      // Se ainda falhou, tentar Fallback 2: Webhook N8N
      if (!success) {
        console.log('📡 Tentativa 3: Webhook N8N Fallback');
        try {
          response = await makeRequest(CONFIG.N8N_FALLBACK_URL, {
            method: 'POST',
            body: {
              action: 'create_instance_fallback',
              instanceName: CONFIG.TEST_INSTANCE_NAME,
              professionalId: CONFIG.TEST_PROFESSIONAL_ID
            }
          });
          
          success = response.statusCode >= 200 && response.statusCode < 300;
          console.log(success ? '✅ Webhook N8N Fallback: OK' : '❌ Webhook N8N Fallback: Falhou');
        } catch (error) {
          console.log('❌ Webhook N8N Fallback: Erro -', error.message);
        }
      }
      
      this.addTestResult('Create Instance Fallback', success, response);
      return { success, response };
    } catch (error) {
      console.log('❌ Erro no teste Create Instance Fallback:', error.message);
      this.addTestResult('Create Instance Fallback', false, null, error);
      return { success: false, error };
    }
  }
  
  // Teste 3: Sistema de Fallback para QR Code
  async testQRCodeFallback() {
    console.log('\n📱 Testando QR Code com Fallback...');
    
    try {
      let success = false;
      let response = null;
      
      // Tentativa 1: Evolution API direta
      console.log('📡 Tentativa 1: QR Code via Evolution API');
      try {
        response = await makeRequest(`${CONFIG.EVOLUTION_API_URL}/instance/connect/${CONFIG.TEST_INSTANCE_NAME}`, {
          method: 'GET',
          headers: {
            'apikey': CONFIG.EVOLUTION_API_KEY
          }
        });
        
        success = response.statusCode >= 200 && response.statusCode < 300 && 
                 (response.json?.qrcode || response.json?.base64);
        console.log(success ? '✅ QR Code Evolution API: OK' : '❌ QR Code Evolution API: Falhou');
      } catch (error) {
        console.log('❌ QR Code Evolution API: Erro -', error.message);
      }
      
      // Fallback 1: Proxy Supabase
      if (!success) {
        console.log('📡 Tentativa 2: QR Code via Proxy Supabase');
        try {
          response = await makeRequest(CONFIG.SUPABASE_PROXY_URL, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${CONFIG.SUPABASE_ANON_KEY}`
            },
            body: {
              action: 'get_qrcode',
              instanceName: CONFIG.TEST_INSTANCE_NAME
            }
          });
          
          success = response.statusCode >= 200 && response.statusCode < 300;
          console.log(success ? '✅ QR Code Proxy Supabase: OK' : '❌ QR Code Proxy Supabase: Falhou');
        } catch (error) {
          console.log('❌ QR Code Proxy Supabase: Erro -', error.message);
        }
      }
      
      // Fallback 2: Webhook N8N
      if (!success) {
        console.log('📡 Tentativa 3: QR Code via Webhook N8N');
        try {
          response = await makeRequest(CONFIG.N8N_FALLBACK_URL, {
            method: 'POST',
            body: {
              action: 'get_qrcode_fallback',
              instanceName: CONFIG.TEST_INSTANCE_NAME
            }
          });
          
          success = response.statusCode >= 200 && response.statusCode < 300;
          console.log(success ? '✅ QR Code Webhook N8N: OK' : '❌ QR Code Webhook N8N: Falhou');
        } catch (error) {
          console.log('❌ QR Code Webhook N8N: Erro -', error.message);
        }
      }
      
      this.addTestResult('QR Code Fallback', success, response);
      return { success, response };
    } catch (error) {
      console.log('❌ Erro no teste QR Code Fallback:', error.message);
      this.addTestResult('QR Code Fallback', false, null, error);
      return { success: false, error };
    }
  }
  
  // Teste 4: Integração com Supabase (baseado nos nós de Supabase)
  async testSupabaseIntegration() {
    console.log('\n🗄️ Testando Integração com Supabase...');
    
    try {
      // Simular inserção na tabela whatsapp_connection
      const testData = {
        professional_id: CONFIG.TEST_PROFESSIONAL_ID,
        instance_name: CONFIG.TEST_INSTANCE_NAME,
        status: 'qr_ready',
        qr_code: 'test-qr-code-data',
        created_at: new Date().toISOString()
      };
      
      const response = await makeRequest(`${CONFIG.SUPABASE_URL}/rest/v1/whatsapp_connection`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${CONFIG.SUPABASE_ANON_KEY}`,
          'apikey': CONFIG.SUPABASE_ANON_KEY,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: testData
      });
      
      const success = response.statusCode >= 200 && response.statusCode < 300;
      this.addTestResult('Supabase Integration', success, response);
      
      if (success) {
        console.log('✅ Integração Supabase: OK');
        
        // Tentar limpar dados de teste
        try {
          await makeRequest(`${CONFIG.SUPABASE_URL}/rest/v1/whatsapp_connection?instance_name=eq.${CONFIG.TEST_INSTANCE_NAME}`, {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${CONFIG.SUPABASE_ANON_KEY}`,
              'apikey': CONFIG.SUPABASE_ANON_KEY
            }
          });
          console.log('🧹 Dados de teste limpos do Supabase');
        } catch (cleanupError) {
          console.log('⚠️ Aviso: Não foi possível limpar dados de teste:', cleanupError.message);
        }
      } else {
        console.log('❌ Integração Supabase falhou:', response.statusCode);
      }
      
      return { success, response };
    } catch (error) {
      console.log('❌ Erro no teste Supabase Integration:', error.message);
      this.addTestResult('Supabase Integration', false, null, error);
      return { success: false, error };
    }
  }
  
  // Teste 5: Simulação de Eventos de Webhook (baseado no Switch Event Type)
  async testWebhookEvents() {
    console.log('\n📨 Testando Eventos de Webhook...');
    
    const events = [
      {
        name: 'QR Code Generated',
        event: 'qrcode.updated',
        data: {
          instance: CONFIG.TEST_INSTANCE_NAME,
          qrcode: 'data:image/png;base64,test-qr-code'
        }
      },
      {
        name: 'Connection Ready',
        event: 'connection.update',
        data: {
          instance: CONFIG.TEST_INSTANCE_NAME,
          state: 'open'
        }
      },
      {
        name: 'Message Received',
        event: 'messages.upsert',
        data: {
          instance: CONFIG.TEST_INSTANCE_NAME,
          messages: [{
            key: { id: 'test-message-id' },
            message: { conversation: 'Test message' }
          }]
        }
      }
    ];
    
    let successCount = 0;
    
    for (const eventTest of events) {
      try {
        console.log(`📡 Testando evento: ${eventTest.name}`);
        
        const response = await makeRequest(CONFIG.N8N_WEBHOOK_URL, {
          method: 'POST',
          body: {
            event: eventTest.event,
            data: eventTest.data,
            timestamp: new Date().toISOString()
          }
        });
        
        const success = response.statusCode >= 200 && response.statusCode < 300;
        if (success) {
          successCount++;
          console.log(`✅ ${eventTest.name}: OK`);
        } else {
          console.log(`❌ ${eventTest.name}: Falhou (${response.statusCode})`);
        }
        
        this.addTestResult(`Webhook Event - ${eventTest.name}`, success, response);
      } catch (error) {
        console.log(`❌ ${eventTest.name}: Erro -`, error.message);
        this.addTestResult(`Webhook Event - ${eventTest.name}`, false, null, error);
      }
    }
    
    const overallSuccess = successCount === events.length;
    console.log(`📊 Eventos processados: ${successCount}/${events.length}`);
    
    return { success: overallSuccess, successCount, totalEvents: events.length };
  }
  
  // Teste 6: Teste de Deleção com Fallback
  async testDeleteInstanceFallback() {
    console.log('\n🗑️ Testando Deleção de Instância com Fallback...');
    
    try {
      let success = false;
      let response = null;
      
      // Tentativa 1: Evolution API direta
      console.log('📡 Tentativa 1: Deleção via Evolution API');
      try {
        response = await makeRequest(`${CONFIG.EVOLUTION_API_URL}/instance/delete/${CONFIG.TEST_INSTANCE_NAME}`, {
          method: 'DELETE',
          headers: {
            'apikey': CONFIG.EVOLUTION_API_KEY
          }
        });
        
        success = response.statusCode >= 200 && response.statusCode < 300;
        console.log(success ? '✅ Deleção Evolution API: OK' : '❌ Deleção Evolution API: Falhou');
      } catch (error) {
        console.log('❌ Deleção Evolution API: Erro -', error.message);
      }
      
      // Fallback: Webhook N8N
      if (!success) {
        console.log('📡 Tentativa 2: Deleção via Webhook N8N');
        try {
          response = await makeRequest(CONFIG.N8N_FALLBACK_URL, {
            method: 'POST',
            body: {
              action: 'delete_instance_fallback',
              instanceName: CONFIG.TEST_INSTANCE_NAME,
              professionalId: CONFIG.TEST_PROFESSIONAL_ID
            }
          });
          
          success = response.statusCode >= 200 && response.statusCode < 300;
          console.log(success ? '✅ Deleção Webhook N8N: OK' : '❌ Deleção Webhook N8N: Falhou');
        } catch (error) {
          console.log('❌ Deleção Webhook N8N: Erro -', error.message);
        }
      }
      
      this.addTestResult('Delete Instance Fallback', success, response);
      return { success, response };
    } catch (error) {
      console.log('❌ Erro no teste Delete Instance Fallback:', error.message);
      this.addTestResult('Delete Instance Fallback', false, null, error);
      return { success: false, error };
    }
  }
  
  // Executar todos os testes
  async runAllTests() {
    console.log('🚀 === INICIANDO TESTES DO WORKFLOW N8N WHATSAPP ===');
    console.log('📋 Instância de teste:', CONFIG.TEST_INSTANCE_NAME);
    console.log('👤 Professional ID:', CONFIG.TEST_PROFESSIONAL_ID);
    console.log('⏰ Timeout:', CONFIG.TIMEOUT + 'ms');
    
    const startTime = Date.now();
    
    // Executar testes em sequência
    await this.testWebhookMultiClient();
    await sleep(1000); // Pequena pausa entre testes
    
    await this.testCreateInstanceFallback();
    await sleep(1000);
    
    await this.testQRCodeFallback();
    await sleep(1000);
    
    await this.testSupabaseIntegration();
    await sleep(1000);
    
    await this.testWebhookEvents();
    await sleep(1000);
    
    await this.testDeleteInstanceFallback();
    
    const totalTime = Date.now() - startTime;
    
    // Gerar relatório
    this.generateReport(totalTime);
    
    return this.testResults;
  }
  
  // Gerar relatório dos testes
  generateReport(totalTime) {
    console.log('\n📊 === RELATÓRIO DOS TESTES ===');
    
    const totalTests = this.testResults.length;
    const passedTests = this.testResults.filter(r => r.success).length;
    const failedTests = totalTests - passedTests;
    const successRate = ((passedTests / totalTests) * 100).toFixed(1);
    
    console.log(`⏱️ Tempo total: ${totalTime}ms`);
    console.log(`📊 Total de testes: ${totalTests}`);
    console.log(`✅ Testes aprovados: ${passedTests}`);
    console.log(`❌ Testes falharam: ${failedTests}`);
    console.log(`📈 Taxa de sucesso: ${successRate}%`);
    
    console.log('\n📋 === DETALHES DOS TESTES ===');
    this.testResults.forEach(result => {
      const status = result.success ? '✅' : '❌';
      console.log(`${status} ${result.testName}: ${result.success ? 'PASSOU' : 'FALHOU'}`);
      if (!result.success && result.error) {
        console.log(`   └─ Erro: ${result.error}`);
      }
    });
    
    // Salvar relatório em arquivo
    const reportData = {
      summary: {
        totalTime,
        totalTests,
        passedTests,
        failedTests,
        successRate: parseFloat(successRate)
      },
      config: CONFIG,
      results: this.testResults,
      timestamp: new Date().toISOString()
    };
    
    const reportPath = `./n8n-workflow-test-report-${Date.now()}.json`;
    fs.writeFileSync(reportPath, JSON.stringify(reportData, null, 2));
    console.log(`\n💾 Relatório salvo em: ${reportPath}`);
    
    // Recomendações
    if (failedTests > 0) {
      console.log('\n⚠️ === RECOMENDAÇÕES ===');
      console.log('1. Verifique se o workflow N8N está ativo e acessível');
      console.log('2. Valide as URLs e chaves de API configuradas');
      console.log('3. Confirme se a Evolution API está funcionando');
      console.log('4. Teste a conectividade com o Supabase');
      console.log('5. Verifique os logs do N8N para mais detalhes');
    }
  }
}

// Função principal
async function main() {
  try {
    // Verificar se o arquivo do workflow existe
    const workflowPath = '/www/wwwroot/agenda_livre/n8n/whatsapp_connection_workflow_multi_client.json';
    if (fs.existsSync(workflowPath)) {
      console.log('✅ Arquivo do workflow encontrado:', workflowPath);
      
      // Carregar e validar o workflow
      try {
        const workflowData = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));
        console.log('✅ Workflow carregado com sucesso');
        console.log('📋 Nós no workflow:', workflowData.nodes?.length || 0);
      } catch (parseError) {
        console.log('⚠️ Aviso: Erro ao parsear workflow:', parseError.message);
      }
    } else {
      console.log('⚠️ Aviso: Arquivo do workflow não encontrado:', workflowPath);
    }
    
    // Executar testes
    const tester = new N8NWorkflowTester();
    await tester.runAllTests();
    
  } catch (error) {
    console.error('💥 Erro fatal:', error.message);
    process.exit(1);
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  main();
}

module.exports = {
  N8NWorkflowTester,
  CONFIG,
  makeRequest,
  retryWithBackoff
};

// Instruções de uso
console.log(`
📖 === INSTRUÇÕES DE USO ===

1. Configure as variáveis de ambiente:
   export N8N_WEBHOOK_URL="https://seu-n8n.com/webhook/whatsapp-multi-client"
   export EVOLUTION_API_URL="https://sua-evolution-api.com"
   export EVOLUTION_API_KEY="sua-chave-da-api"
   export SUPABASE_URL="https://seu-projeto.supabase.co"
   export SUPABASE_ANON_KEY="sua-chave-anonima"

2. Execute o script:
   node test-n8n-workflow-specific.js

3. Verifique o relatório gerado em JSON

4. Para testes em produção, ajuste as URLs e chaves conforme necessário
`);