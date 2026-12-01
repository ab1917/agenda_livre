#!/usr/bin/env node

// Script para ativar workflow via interface web do N8N
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

// Configurações
const N8N_CONFIG = {
  BASE_URL: 'https://n8n.ab7digital.com.br',
  USERNAME: 'abmessias.ti@gmail.com',
  PASSWORD: 'L@ranjeiras777'
};

// Função para fazer login no N8N
async function loginToN8N(page) {
  console.log('🔐 Fazendo login no N8N...');
  
  await page.goto(`${N8N_CONFIG.BASE_URL}/signin`);
  await page.waitForSelector('input[type="email"]', { timeout: 10000 });
  
  // Preencher credenciais
  await page.type('input[type="email"]', N8N_CONFIG.USERNAME);
  await page.type('input[type="password"]', N8N_CONFIG.PASSWORD);
  
  // Clicar no botão de login
  await page.click('button[type="submit"]');
  
  // Aguardar redirecionamento
  await page.waitForNavigation({ waitUntil: 'networkidle0' });
  
  console.log('✅ Login realizado com sucesso!');
}

// Função para importar workflow
async function importWorkflow(page) {
  console.log('📥 Importando workflow...');
  
  const workflowPath = path.join(__dirname, 'n8n', 'whatsapp_connection_workflow_multi_client.json');
  
  if (!fs.existsSync(workflowPath)) {
    throw new Error(`Arquivo do workflow não encontrado: ${workflowPath}`);
  }
  
  const workflowData = fs.readFileSync(workflowPath, 'utf8');
  
  // Ir para página de workflows
  await page.goto(`${N8N_CONFIG.BASE_URL}/workflows`);
  await page.waitForSelector('[data-test-id="workflows-list"]', { timeout: 10000 });
  
  // Procurar botão de importar
  const importButton = await page.$('[data-test-id="import-workflow-button"]');
  if (importButton) {
    await importButton.click();
  } else {
    // Tentar menu de opções
    await page.click('[data-test-id="workflow-add-button"]');
    await page.waitForSelector('[data-test-id="import-workflow-option"]');
    await page.click('[data-test-id="import-workflow-option"]');
  }
  
  // Aguardar modal de importação
  await page.waitForSelector('textarea', { timeout: 5000 });
  
  // Colar dados do workflow
  await page.evaluate((data) => {
    const textarea = document.querySelector('textarea');
    if (textarea) {
      textarea.value = data;
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }, workflowData);
  
  // Confirmar importação
  await page.click('button[data-test-id="import-workflow-button"]');
  
  console.log('✅ Workflow importado!');
}

// Função para ativar workflow
async function activateWorkflow(page) {
  console.log('🔄 Ativando workflow...');
  
  // Aguardar carregamento do editor
  await page.waitForSelector('[data-test-id="workflow-activate-button"]', { timeout: 10000 });
  
  // Verificar se já está ativo
  const isActive = await page.$('[data-test-id="workflow-deactivate-button"]');
  
  if (isActive) {
    console.log('✅ Workflow já está ativo!');
    return true;
  }
  
  // Ativar workflow
  await page.click('[data-test-id="workflow-activate-button"]');
  
  // Aguardar confirmação
  await page.waitForSelector('[data-test-id="workflow-deactivate-button"]', { timeout: 5000 });
  
  console.log('✅ Workflow ativado com sucesso!');
  return true;
}

// Função para verificar webhooks ativos
async function checkActiveWebhooks(page) {
  console.log('🔍 Verificando webhooks ativos...');
  
  try {
    // Ir para configurações de webhooks
    await page.goto(`${N8N_CONFIG.BASE_URL}/settings/api`);
    await page.waitForTimeout(2000);
    
    // Capturar informações da página
    const pageContent = await page.content();
    
    if (pageContent.includes('evolution-api-multi')) {
      console.log('✅ Webhook evolution-api-multi encontrado!');
    } else {
      console.log('⚠️  Webhook evolution-api-multi não encontrado na lista');
    }
    
  } catch (error) {
    console.log('⚠️  Não foi possível verificar webhooks:', error.message);
  }
}

// Função principal
async function main() {
  console.log('🚀 Iniciando ativação do workflow via interface web...');
  
  let browser;
  
  try {
    // Iniciar browser
    browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--disable-gpu'
      ]
    });
    
    const page = await browser.newPage();
    
    // Configurar viewport
    await page.setViewport({ width: 1280, height: 720 });
    
    // Fazer login
    await loginToN8N(page);
    
    // Verificar se workflow já existe
    await page.goto(`${N8N_CONFIG.BASE_URL}/workflows`);
    await page.waitForTimeout(2000);
    
    const pageContent = await page.content();
    const hasWhatsAppWorkflow = pageContent.includes('WhatsApp') || pageContent.includes('Multi-Client');
    
    if (!hasWhatsAppWorkflow) {
      // Importar workflow
      await importWorkflow(page);
    } else {
      console.log('📋 Workflow WhatsApp já existe, navegando para ele...');
      
      // Clicar no workflow existente
      const workflowLink = await page.$('a[href*="workflow"]');
      if (workflowLink) {
        await workflowLink.click();
        await page.waitForNavigation({ waitUntil: 'networkidle0' });
      }
    }
    
    // Ativar workflow
    await activateWorkflow(page);
    
    // Verificar webhooks
    await checkActiveWebhooks(page);
    
    console.log('\n🎉 Processo concluído com sucesso!');
    console.log('🔗 Webhook deve estar disponível em:');
    console.log(`   ${N8N_CONFIG.BASE_URL}/webhook/evolution-api-multi/evolution-api/connection-status/:instanceName`);
    
  } catch (error) {
    console.error('💥 Erro durante execução:', error.message);
    throw error;
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  main().catch((error) => {
    console.error('💥 Falha na execução:', error.message);
    process.exit(1);
  });
}

module.exports = { main };