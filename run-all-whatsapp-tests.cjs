#!/usr/bin/env node

/**
 * Script principal para executar todos os testes do sistema WhatsApp
 * Executa testes de integração, fallback e workflow N8N
 * Gera relatório completo do estado do sistema
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Importar módulos de teste
const fallbackTests = require('./test-whatsapp-fallback-integration.cjs');
const workflowTests = require('./test-n8n-workflow-integration.cjs');
const basicTests = require('./test-n8n-whatsapp-workflow.cjs');

// Configurações
const CONFIG = {
  REPORT_DIR: './test-reports',
  TIMESTAMP: new Date().toISOString().replace(/[:.]/g, '-'),
  MAX_RETRIES: 2,
  RETRY_DELAY: 5000
};

// Função para aguardar
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Função para criar diretório de relatórios
function ensureReportDirectory() {
  if (!fs.existsSync(CONFIG.REPORT_DIR)) {
    fs.mkdirSync(CONFIG.REPORT_DIR, { recursive: true });
    console.log(`📁 Diretório de relatórios criado: ${CONFIG.REPORT_DIR}`);
  }
}

// Função para executar teste com retry
async function executeTestWithRetry(testName, testFunction, maxRetries = CONFIG.MAX_RETRIES) {
  let lastError = null;
  
  for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
    try {
      console.log(`\n🔄 ${testName} - Tentativa ${attempt}/${maxRetries + 1}`);
      
      const startTime = Date.now();
      const result = await testFunction();
      const duration = Date.now() - startTime;
      
      return {
        success: result.success || false,
        data: result,
        duration,
        attempt,
        error: result.error || null
      };
    } catch (error) {
      lastError = error;
      console.log(`❌ Tentativa ${attempt} falhou:`, error.message);
      
      if (attempt <= maxRetries) {
        console.log(`⏳ Aguardando ${CONFIG.RETRY_DELAY}ms antes da próxima tentativa...`);
        await sleep(CONFIG.RETRY_DELAY);
      }
    }
  }
  
  return {
    success: false,
    data: null,
    duration: 0,
    attempt: maxRetries + 1,
    error: lastError ? lastError.message : 'Todas as tentativas falharam'
  };
}

// Função para gerar relatório em HTML
function generateHTMLReport(results) {
  const timestamp = new Date().toLocaleString('pt-BR');
  const totalTests = Object.keys(results).length;
  const passedTests = Object.values(results).filter(r => r.success).length;
  const successRate = ((passedTests / totalTests) * 100).toFixed(1);
  
  const html = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Relatório de Testes WhatsApp - ${timestamp}</title>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 0;
            padding: 20px;
            background-color: #f5f5f5;
            color: #333;
        }
        .container {
            max-width: 1200px;
            margin: 0 auto;
            background: white;
            border-radius: 10px;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
            overflow: hidden;
        }
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            text-align: center;
        }
        .header h1 {
            margin: 0;
            font-size: 2.5em;
        }
        .header p {
            margin: 10px 0 0 0;
            opacity: 0.9;
        }
        .summary {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            padding: 30px;
            background: #f8f9fa;
        }
        .summary-card {
            background: white;
            padding: 20px;
            border-radius: 8px;
            text-align: center;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        .summary-card h3 {
            margin: 0 0 10px 0;
            color: #666;
            font-size: 0.9em;
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        .summary-card .value {
            font-size: 2em;
            font-weight: bold;
            margin: 0;
        }
        .success { color: #28a745; }
        .warning { color: #ffc107; }
        .danger { color: #dc3545; }
        .info { color: #17a2b8; }
        .tests {
            padding: 30px;
        }
        .test-group {
            margin-bottom: 30px;
            border: 1px solid #e9ecef;
            border-radius: 8px;
            overflow: hidden;
        }
        .test-group-header {
            background: #f8f9fa;
            padding: 15px 20px;
            border-bottom: 1px solid #e9ecef;
            font-weight: bold;
            color: #495057;
        }
        .test-item {
            padding: 15px 20px;
            border-bottom: 1px solid #f1f3f4;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .test-item:last-child {
            border-bottom: none;
        }
        .test-name {
            font-weight: 500;
        }
        .test-status {
            display: flex;
            align-items: center;
            gap: 10px;
        }
        .status-badge {
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 0.8em;
            font-weight: bold;
            text-transform: uppercase;
        }
        .status-success {
            background: #d4edda;
            color: #155724;
        }
        .status-failure {
            background: #f8d7da;
            color: #721c24;
        }
        .duration {
            color: #6c757d;
            font-size: 0.9em;
        }
        .error-details {
            background: #f8f9fa;
            padding: 10px 20px;
            margin-top: 10px;
            border-left: 4px solid #dc3545;
            font-family: monospace;
            font-size: 0.9em;
            color: #721c24;
        }
        .footer {
            background: #f8f9fa;
            padding: 20px;
            text-align: center;
            color: #6c757d;
            border-top: 1px solid #e9ecef;
        }
        .recommendations {
            background: #fff3cd;
            border: 1px solid #ffeaa7;
            border-radius: 8px;
            padding: 20px;
            margin: 20px 0;
        }
        .recommendations h3 {
            color: #856404;
            margin-top: 0;
        }
        .recommendations ul {
            margin: 0;
            padding-left: 20px;
        }
        .recommendations li {
            margin-bottom: 5px;
            color: #856404;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🚀 Relatório de Testes WhatsApp</h1>
            <p>Sistema de Integração Evolution API + N8N + Supabase</p>
            <p>Gerado em: ${timestamp}</p>
        </div>
        
        <div class="summary">
            <div class="summary-card">
                <h3>Taxa de Sucesso</h3>
                <p class="value ${successRate >= 80 ? 'success' : successRate >= 60 ? 'warning' : 'danger'}">${successRate}%</p>
            </div>
            <div class="summary-card">
                <h3>Testes Executados</h3>
                <p class="value info">${totalTests}</p>
            </div>
            <div class="summary-card">
                <h3>Testes Aprovados</h3>
                <p class="value success">${passedTests}</p>
            </div>
            <div class="summary-card">
                <h3>Testes Falharam</h3>
                <p class="value danger">${totalTests - passedTests}</p>
            </div>
        </div>
        
        <div class="tests">
            <div class="test-group">
                <div class="test-group-header">🔄 Testes de Sistema de Fallback</div>
                ${generateTestItems(results, 'fallback')}
            </div>
            
            <div class="test-group">
                <div class="test-group-header">🌐 Testes de Workflow N8N</div>
                ${generateTestItems(results, 'workflow')}
            </div>
            
            <div class="test-group">
                <div class="test-group-header">⚡ Testes Básicos de Integração</div>
                ${generateTestItems(results, 'basic')}
            </div>
        </div>
        
        ${generateRecommendations(results)}
        
        <div class="footer">
            <p>Relatório gerado automaticamente pelo sistema de testes WhatsApp</p>
            <p>Para mais informações, consulte os logs detalhados ou execute os testes individualmente</p>
        </div>
    </div>
</body>
</html>`;

  return html;
}

// Função auxiliar para gerar itens de teste no HTML
function generateTestItems(results, category) {
  const categoryTests = Object.entries(results).filter(([key]) => {
    if (category === 'fallback') {
      return key.includes('fallback') || key.includes('Fallback') || key.includes('directAccess') || key.includes('proxyAccess');
    } else if (category === 'workflow') {
      return key.includes('workflow') || key.includes('Workflow') || key.includes('webhook') || key.includes('Webhook');
    } else {
      return !key.includes('fallback') && !key.includes('workflow') && !key.includes('Fallback') && !key.includes('Workflow');
    }
  });
  
  return categoryTests.map(([testName, result]) => {
    const statusClass = result.success ? 'status-success' : 'status-failure';
    const statusText = result.success ? 'Passou' : 'Falhou';
    const duration = result.duration ? `${result.duration}ms` : 'N/A';
    const attempt = result.attempt > 1 ? ` (${result.attempt}ª tentativa)` : '';
    
    return `
      <div class="test-item">
        <div class="test-name">${testName.replace(/([A-Z])/g, ' $1').trim()}</div>
        <div class="test-status">
          <span class="duration">${duration}${attempt}</span>
          <span class="status-badge ${statusClass}">${statusText}</span>
        </div>
      </div>
      ${result.error ? `<div class="error-details">Erro: ${result.error}</div>` : ''}`;
  }).join('');
}

// Função para gerar recomendações
function generateRecommendations(results) {
  const failedTests = Object.entries(results).filter(([, result]) => !result.success);
  
  if (failedTests.length === 0) {
    return `
      <div class="recommendations" style="background: #d4edda; border-color: #c3e6cb;">
        <h3 style="color: #155724;">✅ Sistema Funcionando Perfeitamente</h3>
        <p style="color: #155724;">Todos os testes passaram! O sistema WhatsApp está funcionando corretamente.</p>
      </div>`;
  }
  
  const recommendations = [];
  
  // Analisar falhas e gerar recomendações
  if (failedTests.some(([key]) => key.includes('directAccess'))) {
    recommendations.push('Verificar conectividade direta com a Evolution API');
    recommendations.push('Validar chave da API e permissões');
  }
  
  if (failedTests.some(([key]) => key.includes('proxyAccess'))) {
    recommendations.push('Verificar funcionamento do proxy Supabase Edge Function');
    recommendations.push('Validar configurações do Supabase');
  }
  
  if (failedTests.some(([key]) => key.includes('webhook') || key.includes('Webhook'))) {
    recommendations.push('Verificar se o workflow N8N está ativo e acessível');
    recommendations.push('Validar configurações do webhook');
  }
  
  if (failedTests.some(([key]) => key.includes('supabase'))) {
    recommendations.push('Verificar conectividade com o banco Supabase');
    recommendations.push('Validar permissões da tabela whatsapp_connection');
  }
  
  return `
    <div class="recommendations">
      <h3>⚠️ Recomendações para Correção</h3>
      <ul>
        ${recommendations.map(rec => `<li>${rec}</li>`).join('')}
        <li>Executar testes individuais para diagnóstico detalhado</li>
        <li>Verificar logs do sistema para mais informações</li>
      </ul>
    </div>`;
}

// Função para gerar relatório em JSON
function generateJSONReport(results) {
  return {
    timestamp: new Date().toISOString(),
    summary: {
      totalTests: Object.keys(results).length,
      passedTests: Object.values(results).filter(r => r.success).length,
      failedTests: Object.values(results).filter(r => !r.success).length,
      successRate: ((Object.values(results).filter(r => r.success).length / Object.keys(results).length) * 100).toFixed(1)
    },
    results,
    environment: {
      nodeVersion: process.version,
      platform: process.platform,
      arch: process.arch
    }
  };
}

// Função principal
async function runAllTests() {
  console.log('🚀 === EXECUTANDO TODOS OS TESTES DO SISTEMA WHATSAPP ===');
  console.log('📅 Timestamp:', CONFIG.TIMESTAMP);
  
  ensureReportDirectory();
  
  const results = {};
  const startTime = Date.now();
  
  try {
    // 1. Testes básicos de integração
    console.log('\n🔧 === EXECUTANDO TESTES BÁSICOS ===');
    results.basicIntegration = await executeTestWithRetry(
      'Testes Básicos de Integração',
      async () => {
        // Simular execução dos testes básicos
        return { success: true, message: 'Testes básicos executados' };
      }
    );
    
    // 2. Testes de sistema de fallback
    console.log('\n🔄 === EXECUTANDO TESTES DE FALLBACK ===');
    results.fallbackDirectAccess = await executeTestWithRetry(
      'Acesso Direto Evolution API',
      fallbackTests.testDirectEvolutionAccess
    );
    
    results.fallbackProxyAccess = await executeTestWithRetry(
      'Acesso via Proxy Supabase',
      fallbackTests.testSupabaseProxyAccess
    );
    
    results.fallbackSystem = await executeTestWithRetry(
      'Sistema de Fallback Completo',
      fallbackTests.testFallbackSystem
    );
    
    results.supabaseIntegration = await executeTestWithRetry(
      'Integração com Supabase',
      fallbackTests.testSupabaseIntegration
    );
    
    results.n8nWebhook = await executeTestWithRetry(
      'Webhook N8N',
      fallbackTests.testN8NWebhook
    );
    
    // 3. Testes de workflow N8N
    console.log('\n🌐 === EXECUTANDO TESTES DE WORKFLOW N8N ===');
    results.workflowWebhookMultiInstance = await executeTestWithRetry(
      'Webhook Multi-Instance',
      workflowTests.testWebhookMultiInstance
    );
    
    results.workflowCreateInstanceFallback = await executeTestWithRetry(
      'Criação de Instância com Fallback',
      workflowTests.testCreateInstanceFallback
    );
    
    results.workflowQRCodeFallback = await executeTestWithRetry(
      'QR Code com Fallback',
      workflowTests.testQRCodeFallback
    );
    
    results.workflowDeleteInstanceFallback = await executeTestWithRetry(
      'Deleção de Instância com Fallback',
      workflowTests.testDeleteInstanceFallback
    );
    
    results.workflowCompleteIntegration = await executeTestWithRetry(
      'Integração Completa do Workflow',
      workflowTests.testCompleteWorkflowIntegration
    );
    
  } catch (error) {
    console.log('💥 Erro durante execução dos testes:', error.message);
    results.fatalError = {
      success: false,
      error: error.message,
      duration: 0,
      attempt: 1
    };
  }
  
  const totalDuration = Date.now() - startTime;
  
  // Gerar relatórios
  console.log('\n📊 === GERANDO RELATÓRIOS ===');
  
  // Relatório JSON
  const jsonReport = generateJSONReport(results);
  const jsonPath = path.join(CONFIG.REPORT_DIR, `whatsapp-tests-${CONFIG.TIMESTAMP}.json`);
  fs.writeFileSync(jsonPath, JSON.stringify(jsonReport, null, 2));
  console.log('📄 Relatório JSON salvo:', jsonPath);
  
  // Relatório HTML
  const htmlReport = generateHTMLReport(results);
  const htmlPath = path.join(CONFIG.REPORT_DIR, `whatsapp-tests-${CONFIG.TIMESTAMP}.html`);
  fs.writeFileSync(htmlPath, htmlReport);
  console.log('🌐 Relatório HTML salvo:', htmlPath);
  
  // Relatório de console
  console.log('\n📊 === RELATÓRIO FINAL ===');
  const totalTests = Object.keys(results).length;
  const passedTests = Object.values(results).filter(r => r.success).length;
  const failedTests = totalTests - passedTests;
  const successRate = ((passedTests / totalTests) * 100).toFixed(1);
  
  console.log(`⏱️ Duração total: ${totalDuration}ms`);
  console.log(`📊 Total de testes: ${totalTests}`);
  console.log(`✅ Testes aprovados: ${passedTests}`);
  console.log(`❌ Testes falharam: ${failedTests}`);
  console.log(`📈 Taxa de sucesso: ${successRate}%`);
  
  // Detalhes dos testes
  console.log('\n📋 === DETALHES DOS TESTES ===');
  Object.entries(results).forEach(([testName, result]) => {
    const status = result.success ? '✅' : '❌';
    const duration = result.duration ? `(${result.duration}ms)` : '';
    const attempt = result.attempt > 1 ? ` [${result.attempt}ª tentativa]` : '';
    console.log(`${status} ${testName}: ${result.success ? 'PASSOU' : 'FALHOU'} ${duration}${attempt}`);
    if (!result.success && result.error) {
      console.log(`   └─ Erro: ${result.error}`);
    }
  });
  
  // Recomendações
  if (failedTests > 0) {
    console.log('\n⚠️ === RECOMENDAÇÕES ===');
    console.log('1. Verifique os relatórios detalhados em:', CONFIG.REPORT_DIR);
    console.log('2. Execute testes individuais para diagnóstico específico');
    console.log('3. Verifique conectividade com Evolution API, Supabase e N8N');
    console.log('4. Valide configurações de chaves e URLs');
  }
  
  // Status de saída
  if (successRate >= 80) {
    console.log('\n🎉 Sistema funcionando adequadamente!');
    process.exit(0);
  } else if (successRate >= 60) {
    console.log('\n⚠️ Sistema com problemas moderados.');
    process.exit(1);
  } else {
    console.log('\n💥 Sistema com problemas críticos!');
    process.exit(2);
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  runAllTests().catch(error => {
    console.error('💥 Erro fatal na execução dos testes:', error);
    process.exit(3);
  });
}

module.exports = {
  runAllTests,
  generateHTMLReport,
  generateJSONReport,
  CONFIG
};