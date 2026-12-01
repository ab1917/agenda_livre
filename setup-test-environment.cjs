#!/usr/bin/env node

/**
 * Script de configuração para testes do sistema WhatsApp
 * Configura variáveis de ambiente e executa testes
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { execSync } = require('child_process');

// Interface para input do usuário
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// Função para fazer perguntas
function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

// Configurações padrão
const DEFAULT_CONFIG = {
  N8N_WEBHOOK_URL: 'https://n8n.yourdomain.com/webhook/whatsapp-multi-client',
  N8N_FALLBACK_URL: 'https://n8n.yourdomain.com/webhook/whatsapp-fallback',
  EVOLUTION_API_URL: 'https://evolution.yourdomain.com',
  EVOLUTION_API_KEY: 'your-evolution-api-key',
  SUPABASE_URL: 'https://oujlbmfqsgwsxddgualz.supabase.co',
  SUPABASE_ANON_KEY: 'your-supabase-anon-key',
  SUPABASE_PROXY_URL: 'https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/whatsapp-proxy'
};

// Função para detectar configurações existentes
function detectExistingConfig() {
  const config = {};
  
  // Tentar ler de .env
  const envPath = './.env';
  if (fs.existsSync(envPath)) {
    console.log('📄 Arquivo .env encontrado, carregando configurações...');
    const envContent = fs.readFileSync(envPath, 'utf8');
    
    envContent.split('\n').forEach(line => {
      const [key, value] = line.split('=');
      if (key && value && Object.keys(DEFAULT_CONFIG).includes(key.trim())) {
        config[key.trim()] = value.trim().replace(/["']/g, '');
      }
    });
  }
  
  // Tentar ler de variáveis de ambiente
  Object.keys(DEFAULT_CONFIG).forEach(key => {
    if (process.env[key]) {
      config[key] = process.env[key];
    }
  });
  
  // Tentar detectar de arquivos de configuração
  const configFiles = [
    './whatsappInstanceManager-fixed.js',
    './public/assets/whatsappInstanceManager-fixed.js'
  ];
  
  configFiles.forEach(filePath => {
    if (fs.existsSync(filePath)) {
      try {
        const content = fs.readFileSync(filePath, 'utf8');
        
        // Extrair URLs da Evolution API
        const evolutionUrlMatch = content.match(/EVOLUTION_API_URL[\s]*[:=][\s]*['"]([^'"]+)['"]/i);
        if (evolutionUrlMatch && !config.EVOLUTION_API_URL) {
          config.EVOLUTION_API_URL = evolutionUrlMatch[1];
        }
        
        // Extrair chave da API
        const apiKeyMatch = content.match(/API_KEY[\s]*[:=][\s]*['"]([^'"]+)['"]/i);
        if (apiKeyMatch && !config.EVOLUTION_API_KEY) {
          config.EVOLUTION_API_KEY = apiKeyMatch[1];
        }
        
        // Extrair URL do Supabase
        const supabaseUrlMatch = content.match(/SUPABASE_URL[\s]*[:=][\s]*['"]([^'"]+)['"]/i);
        if (supabaseUrlMatch && !config.SUPABASE_URL) {
          config.SUPABASE_URL = supabaseUrlMatch[1];
        }
        
        console.log(`✅ Configurações detectadas em: ${filePath}`);
      } catch (error) {
        console.log(`⚠️ Erro ao ler ${filePath}:`, error.message);
      }
    }
  });
  
  return config;
}

// Função para configuração interativa
async function interactiveSetup() {
  console.log('\n🔧 === CONFIGURAÇÃO INTERATIVA ===\n');
  
  const existingConfig = detectExistingConfig();
  const config = {};
  
  // N8N Webhook URL
  const n8nWebhook = await question(
    `🌐 URL do Webhook N8N Multi-Client [${existingConfig.N8N_WEBHOOK_URL || DEFAULT_CONFIG.N8N_WEBHOOK_URL}]: `
  );
  config.N8N_WEBHOOK_URL = n8nWebhook.trim() || existingConfig.N8N_WEBHOOK_URL || DEFAULT_CONFIG.N8N_WEBHOOK_URL;
  
  // N8N Fallback URL
  const n8nFallback = await question(
    `🔄 URL do Webhook N8N Fallback [${existingConfig.N8N_FALLBACK_URL || DEFAULT_CONFIG.N8N_FALLBACK_URL}]: `
  );
  config.N8N_FALLBACK_URL = n8nFallback.trim() || existingConfig.N8N_FALLBACK_URL || DEFAULT_CONFIG.N8N_FALLBACK_URL;
  
  // Evolution API URL
  const evolutionUrl = await question(
    `📡 URL da Evolution API [${existingConfig.EVOLUTION_API_URL || DEFAULT_CONFIG.EVOLUTION_API_URL}]: `
  );
  config.EVOLUTION_API_URL = evolutionUrl.trim() || existingConfig.EVOLUTION_API_URL || DEFAULT_CONFIG.EVOLUTION_API_URL;
  
  // Evolution API Key
  const evolutionKey = await question(
    `🔑 Chave da Evolution API [${existingConfig.EVOLUTION_API_KEY ? '***' : DEFAULT_CONFIG.EVOLUTION_API_KEY}]: `
  );
  config.EVOLUTION_API_KEY = evolutionKey.trim() || existingConfig.EVOLUTION_API_KEY || DEFAULT_CONFIG.EVOLUTION_API_KEY;
  
  // Supabase URL
  const supabaseUrl = await question(
    `🗄️ URL do Supabase [${existingConfig.SUPABASE_URL || DEFAULT_CONFIG.SUPABASE_URL}]: `
  );
  config.SUPABASE_URL = supabaseUrl.trim() || existingConfig.SUPABASE_URL || DEFAULT_CONFIG.SUPABASE_URL;
  
  // Supabase Anon Key
  const supabaseKey = await question(
    `🔐 Chave Anônima do Supabase [${existingConfig.SUPABASE_ANON_KEY ? '***' : DEFAULT_CONFIG.SUPABASE_ANON_KEY}]: `
  );
  config.SUPABASE_ANON_KEY = supabaseKey.trim() || existingConfig.SUPABASE_ANON_KEY || DEFAULT_CONFIG.SUPABASE_ANON_KEY;
  
  // Supabase Proxy URL
  const supabaseProxy = await question(
    `🔗 URL do Proxy Supabase [${existingConfig.SUPABASE_PROXY_URL || DEFAULT_CONFIG.SUPABASE_PROXY_URL}]: `
  );
  config.SUPABASE_PROXY_URL = supabaseProxy.trim() || existingConfig.SUPABASE_PROXY_URL || DEFAULT_CONFIG.SUPABASE_PROXY_URL;
  
  return config;
}

// Função para salvar configuração
function saveConfig(config) {
  // Salvar em .env
  const envContent = Object.entries(config)
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');
  
  fs.writeFileSync('./.env', envContent);
  console.log('✅ Configurações salvas em .env');
  
  // Salvar em arquivo JSON para backup
  const configPath = './test-config.json';
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
  console.log('✅ Backup das configurações salvo em test-config.json');
}

// Função para validar configuração
async function validateConfig(config) {
  console.log('\n🔍 === VALIDANDO CONFIGURAÇÕES ===\n');
  
  const validations = [];
  
  // Validar URLs
  Object.entries(config).forEach(([key, value]) => {
    if (key.includes('URL')) {
      try {
        new URL(value);
        validations.push({ key, status: 'valid', message: 'URL válida' });
      } catch (error) {
        validations.push({ key, status: 'invalid', message: 'URL inválida' });
      }
    } else if (key.includes('KEY')) {
      if (value && value !== DEFAULT_CONFIG[key] && value.length > 10) {
        validations.push({ key, status: 'valid', message: 'Chave configurada' });
      } else {
        validations.push({ key, status: 'warning', message: 'Chave pode estar incorreta' });
      }
    }
  });
  
  // Mostrar resultados da validação
  validations.forEach(validation => {
    const icon = validation.status === 'valid' ? '✅' : 
                validation.status === 'warning' ? '⚠️' : '❌';
    console.log(`${icon} ${validation.key}: ${validation.message}`);
  });
  
  const hasErrors = validations.some(v => v.status === 'invalid');
  const hasWarnings = validations.some(v => v.status === 'warning');
  
  if (hasErrors) {
    console.log('\n❌ Configuração contém erros. Corrija antes de continuar.');
    return false;
  } else if (hasWarnings) {
    console.log('\n⚠️ Configuração contém avisos. Verifique se está correta.');
    const proceed = await question('Continuar mesmo assim? (s/N): ');
    return proceed.toLowerCase().startsWith('s');
  } else {
    console.log('\n✅ Configuração válida!');
    return true;
  }
}

// Função para executar testes
async function runTests(config) {
  console.log('\n🚀 === EXECUTANDO TESTES ===\n');
  
  // Definir variáveis de ambiente
  Object.entries(config).forEach(([key, value]) => {
    process.env[key] = value;
  });
  
  const testOptions = [
    { name: 'Todos os testes', script: './run-all-whatsapp-tests.js' },
    { name: 'Testes específicos do workflow N8N', script: './test-n8n-workflow-specific.js' },
    { name: 'Testes de integração do fallback', script: './test-whatsapp-fallback-integration.js' },
    { name: 'Testes básicos do N8N', script: './test-n8n-whatsapp-workflow.js' }
  ];
  
  console.log('Escolha qual teste executar:');
  testOptions.forEach((option, index) => {
    console.log(`${index + 1}. ${option.name}`);
  });
  
  const choice = await question('\nDigite o número da opção (1-4) ou Enter para todos: ');
  const selectedIndex = parseInt(choice) - 1;
  
  if (choice === '' || selectedIndex === 0) {
    // Executar todos os testes
    console.log('🔄 Executando todos os testes...');
    try {
      execSync('node ./run-all-whatsapp-tests.js', { stdio: 'inherit', env: process.env });
    } catch (error) {
      console.log('❌ Erro ao executar todos os testes:', error.message);
    }
  } else if (selectedIndex >= 0 && selectedIndex < testOptions.length) {
    // Executar teste específico
    const selectedTest = testOptions[selectedIndex];
    console.log(`🔄 Executando: ${selectedTest.name}...`);
    
    try {
      if (fs.existsSync(selectedTest.script)) {
        execSync(`node ${selectedTest.script}`, { stdio: 'inherit', env: process.env });
      } else {
        console.log(`❌ Script não encontrado: ${selectedTest.script}`);
      }
    } catch (error) {
      console.log(`❌ Erro ao executar ${selectedTest.name}:`, error.message);
    }
  } else {
    console.log('❌ Opção inválida.');
  }
}

// Função para mostrar menu principal
async function showMainMenu() {
  console.log('\n📋 === MENU PRINCIPAL ===\n');
  console.log('1. Configuração interativa');
  console.log('2. Carregar configuração existente');
  console.log('3. Executar testes com configuração atual');
  console.log('4. Validar configuração');
  console.log('5. Mostrar configuração atual');
  console.log('6. Sair');
  
  const choice = await question('\nEscolha uma opção (1-6): ');
  return choice;
}

// Função principal
async function main() {
  console.log('🔧 === CONFIGURADOR DE TESTES WHATSAPP ===');
  console.log('Este script ajuda a configurar e executar testes do sistema WhatsApp\n');
  
  let config = detectExistingConfig();
  
  try {
    while (true) {
      const choice = await showMainMenu();
      
      switch (choice) {
        case '1':
          config = await interactiveSetup();
          saveConfig(config);
          break;
          
        case '2':
          config = detectExistingConfig();
          if (Object.keys(config).length > 0) {
            console.log('✅ Configuração carregada:');
            Object.entries(config).forEach(([key, value]) => {
              const displayValue = key.includes('KEY') ? '***' : value;
              console.log(`  ${key}: ${displayValue}`);
            });
          } else {
            console.log('⚠️ Nenhuma configuração encontrada.');
          }
          break;
          
        case '3':
          if (Object.keys(config).length === 0) {
            console.log('❌ Configure primeiro as variáveis de ambiente.');
            break;
          }
          
          const isValid = await validateConfig(config);
          if (isValid) {
            await runTests(config);
          }
          break;
          
        case '4':
          if (Object.keys(config).length === 0) {
            console.log('❌ Nenhuma configuração para validar.');
          } else {
            await validateConfig(config);
          }
          break;
          
        case '5':
          if (Object.keys(config).length === 0) {
            console.log('⚠️ Nenhuma configuração carregada.');
          } else {
            console.log('\n📋 Configuração atual:');
            Object.entries(config).forEach(([key, value]) => {
              const displayValue = key.includes('KEY') ? '***' : value;
              console.log(`  ${key}: ${displayValue}`);
            });
          }
          break;
          
        case '6':
          console.log('👋 Saindo...');
          rl.close();
          return;
          
        default:
          console.log('❌ Opção inválida. Tente novamente.');
      }
    }
  } catch (error) {
    console.error('💥 Erro:', error.message);
  } finally {
    rl.close();
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  main();
}

module.exports = {
  detectExistingConfig,
  interactiveSetup,
  validateConfig,
  saveConfig,
  DEFAULT_CONFIG
};