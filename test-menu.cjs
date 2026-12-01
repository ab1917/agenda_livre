#!/usr/bin/env node

/**
 * Menu Principal de Testes do Sistema WhatsApp
 * 
 * Este script fornece um menu interativo para executar diferentes
 * tipos de testes do sistema WhatsApp integrado com N8N, Evolution API e Supabase.
 */

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const readline = require('readline');

// Interface para entrada do usuário
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// Configuração dos testes disponíveis
const AVAILABLE_TESTS = {
  '1': {
    name: '🎬 Demonstração Completa do Sistema',
    description: 'Executa uma demonstração end-to-end de todo o sistema',
    script: 'demo-whatsapp-system.cjs',
    duration: '~2-3 minutos'
  },
  '2': {
    name: '🔧 Configuração do Ambiente de Teste',
    description: 'Configura variáveis de ambiente e valida conectividade',
    script: 'setup-test-environment.cjs',
    duration: '~1-2 minutos'
  },
  '3': {
    name: '🚀 Todos os Testes (Completo)',
    description: 'Executa todos os testes disponíveis em sequência',
    script: 'run-all-whatsapp-tests.cjs',
    duration: '~5-10 minutos'
  },
  '4': {
    name: '🎯 Teste Específico do Workflow N8N',
    description: 'Testa especificamente o workflow N8N multi-client',
    script: 'test-n8n-workflow-specific.cjs',
    duration: '~2-3 minutos'
  },
  '5': {
    name: '🔄 Teste do Sistema de Fallback',
    description: 'Testa o sistema de fallback (Evolution API → Proxy → N8N)',
    script: 'test-whatsapp-fallback-integration.cjs',
    duration: '~1-2 minutos'
  },
  '6': {
    name: '🌐 Teste de Integração do Workflow N8N',
    description: 'Testa a integração completa do workflow N8N',
    script: 'test-n8n-workflow-integration.cjs',
    duration: '~2-3 minutos'
  },
  '7': {
    name: '📊 Relatório de Status do Sistema',
    description: 'Gera um relatório detalhado do status atual do sistema',
    script: null,
    action: 'generateStatusReport'
  }
};

// Classe principal do menu
class TestMenu {
  constructor() {
    this.testResults = [];
  }
  
  // Exibir o menu principal
  showMainMenu() {
    console.clear();
    console.log('\n🧪 === MENU DE TESTES DO SISTEMA WHATSAPP ===\n');
    console.log('Escolha uma opção para executar:\n');
    
    Object.entries(AVAILABLE_TESTS).forEach(([key, test]) => {
      console.log(`${key}. ${test.name}`);
      console.log(`   ${test.description}`);
      console.log(`   ⏱️ Duração estimada: ${test.duration || 'Variável'}\n`);
    });
    
    console.log('0. ❌ Sair\n');
    console.log('═'.repeat(60));
  }
  
  // Função para fazer uma pergunta
  async askQuestion(question) {
    return new Promise((resolve) => {
      rl.question(question, (answer) => {
        resolve(answer.trim());
      });
    });
  }
  
  // Executar um script
  async executeScript(scriptPath, testName) {
    return new Promise((resolve) => {
      console.log(`\n🚀 Executando: ${testName}`);
      console.log(`📄 Script: ${scriptPath}`);
      console.log('═'.repeat(60));
      
      const startTime = Date.now();
      
      const child = spawn('node', [scriptPath], {
        stdio: 'inherit',
        cwd: process.cwd()
      });
      
      child.on('close', (code) => {
        const duration = Date.now() - startTime;
        const result = {
          testName,
          scriptPath,
          exitCode: code,
          duration,
          timestamp: new Date().toISOString(),
          success: code === 0
        };
        
        this.testResults.push(result);
        
        console.log('\n═'.repeat(60));
        if (code === 0) {
          console.log(`✅ ${testName} concluído com sucesso!`);
        } else {
          console.log(`❌ ${testName} falhou (código: ${code})`);
        }
        console.log(`⏱️ Tempo de execução: ${duration}ms`);
        
        resolve(result);
      });
      
      child.on('error', (error) => {
        console.log(`💥 Erro ao executar ${testName}:`, error.message);
        resolve({
          testName,
          scriptPath,
          error: error.message,
          success: false,
          timestamp: new Date().toISOString()
        });
      });
    });
  }
  
  // Verificar se um script existe
  checkScriptExists(scriptPath) {
    try {
      return fs.existsSync(scriptPath);
    } catch (error) {
      return false;
    }
  }
  
  // Gerar relatório de status do sistema
  async generateStatusReport() {
    console.log('\n📊 === RELATÓRIO DE STATUS DO SISTEMA ===\n');
    
    const report = {
      timestamp: new Date().toISOString(),
      environment: {
        nodeVersion: process.version,
        platform: process.platform,
        cwd: process.cwd()
      },
      scripts: {},
      configuration: {},
      testHistory: this.testResults
    };
    
    // Verificar scripts disponíveis
    console.log('🔍 Verificando scripts disponíveis...');
    Object.entries(AVAILABLE_TESTS).forEach(([key, test]) => {
      if (test.script) {
        const exists = this.checkScriptExists(test.script);
        report.scripts[test.script] = {
          exists,
          name: test.name,
          description: test.description
        };
        console.log(`${exists ? '✅' : '❌'} ${test.script}`);
      }
    });
    
    // Verificar configurações
    console.log('\n⚙️ Verificando configurações...');
    const requiredVars = [
      'N8N_WEBHOOK_URL',
      'EVOLUTION_API_URL',
      'EVOLUTION_API_KEY',
      'SUPABASE_URL',
      'SUPABASE_ANON_KEY'
    ];
    
    requiredVars.forEach(varName => {
      const exists = !!process.env[varName];
      report.configuration[varName] = {
        configured: exists,
        value: exists ? '***CONFIGURADO***' : 'NÃO CONFIGURADO'
      };
      console.log(`${exists ? '✅' : '❌'} ${varName}`);
    });
    
    // Verificar arquivos de configuração
    console.log('\n📁 Verificando arquivos de configuração...');
    const configFiles = ['.env', 'package.json', 'n8n/whatsapp_connection_workflow_multi_client.json'];
    
    configFiles.forEach(file => {
      const exists = this.checkScriptExists(file);
      report.scripts[file] = { exists };
      console.log(`${exists ? '✅' : '❌'} ${file}`);
    });
    
    // Estatísticas dos testes
    if (this.testResults.length > 0) {
      console.log('\n📈 Histórico de testes desta sessão...');
      const successful = this.testResults.filter(r => r.success).length;
      const total = this.testResults.length;
      
      console.log(`📊 Total de testes executados: ${total}`);
      console.log(`✅ Testes bem-sucedidos: ${successful}`);
      console.log(`❌ Testes falharam: ${total - successful}`);
      console.log(`📈 Taxa de sucesso: ${((successful / total) * 100).toFixed(1)}%`);
      
      report.statistics = {
        totalTests: total,
        successfulTests: successful,
        failedTests: total - successful,
        successRate: ((successful / total) * 100).toFixed(1)
      };
    } else {
      console.log('\n📈 Nenhum teste executado nesta sessão.');
    }
    
    // Salvar relatório
    const reportPath = `./system-status-report-${Date.now()}.json`;
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    
    console.log(`\n💾 Relatório salvo em: ${reportPath}`);
    
    return report;
  }
  
  // Executar uma opção do menu
  async executeOption(option) {
    const test = AVAILABLE_TESTS[option];
    
    if (!test) {
      console.log('❌ Opção inválida!');
      return false;
    }
    
    if (test.action === 'generateStatusReport') {
      await this.generateStatusReport();
      return true;
    }
    
    if (!test.script) {
      console.log('❌ Script não definido para esta opção!');
      return false;
    }
    
    if (!this.checkScriptExists(test.script)) {
      console.log(`❌ Script não encontrado: ${test.script}`);
      console.log('💡 Certifique-se de que todos os scripts estão no diretório atual.');
      return false;
    }
    
    const result = await this.executeScript(test.script, test.name);
    return result.success;
  }
  
  // Loop principal do menu
  async run() {
    console.log('🎉 Bem-vindo ao Sistema de Testes WhatsApp!');
    console.log('Este menu permite executar diferentes tipos de testes do sistema.\n');
    
    while (true) {
      this.showMainMenu();
      
      const choice = await this.askQuestion('Digite sua escolha (0-7): ');
      
      if (choice === '0') {
        console.log('\n👋 Saindo do menu de testes...');
        
        if (this.testResults.length > 0) {
          console.log('\n📊 Resumo da sessão:');
          const successful = this.testResults.filter(r => r.success).length;
          console.log(`✅ Testes executados: ${this.testResults.length}`);
          console.log(`✅ Sucessos: ${successful}`);
          console.log(`❌ Falhas: ${this.testResults.length - successful}`);
        }
        
        break;
      }
      
      if (AVAILABLE_TESTS[choice]) {
        await this.executeOption(choice);
        
        // Pausa antes de voltar ao menu
        await this.askQuestion('\n⏸️ Pressione Enter para voltar ao menu...');
      } else {
        console.log('\n❌ Opção inválida! Tente novamente.');
        await this.askQuestion('⏸️ Pressione Enter para continuar...');
      }
    }
    
    rl.close();
  }
}

// Função principal
async function main() {
  try {
    const menu = new TestMenu();
    await menu.run();
  } catch (error) {
    console.error('💥 Erro no menu de testes:', error.message);
    process.exit(1);
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  main();
}

module.exports = {
  TestMenu,
  AVAILABLE_TESTS
};