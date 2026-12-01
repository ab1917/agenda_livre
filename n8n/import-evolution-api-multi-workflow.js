#!/usr/bin/env node

/**
 * Script para importar e ativar o workflow evolution-api-multi
 * Este workflow contém o webhook correto para o sistema WhatsApp
 */

const fs = require('fs');
const path = require('path');

// Carregar variáveis de ambiente
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const N8N_URL = process.env.N8N_URL || 'https://n8n.ab7digital.com.br';
const N8N_API_KEY = process.env.N8N_API_KEY;

if (!N8N_API_KEY) {
  console.error('❌ N8N_API_KEY não encontrada no arquivo .env');
  console.log('💡 Adicione N8N_API_KEY=sua_api_key no arquivo .env');
  process.exit(1);
}

console.log('🔧 Importando workflow evolution-api-multi...');
console.log('🔗 N8N URL:', N8N_URL);
console.log('🔑 API Key:', N8N_API_KEY.substring(0, 8) + '...');

/**
 * Função para fazer requisições à API do n8n
 */
async function n8nRequest(endpoint, method = 'GET', body = null) {
  const fetch = (await import('node-fetch')).default;
  
  const options = {
    method,
    headers: {
      'X-N8N-API-KEY': N8N_API_KEY,
      'Content-Type': 'application/json'
    }
  };
  
  if (body) {
    options.body = JSON.stringify(body);
  }
  
  console.log(`📡 Fazendo requisição: ${method} ${N8N_URL}/api/v1/${endpoint}`);
  
  const response = await fetch(`${N8N_URL}/api/v1/${endpoint}`, options);
  
  console.log(`📊 Status da resposta: ${response.status}`);
  
  if (!response.ok) {
    const errorText = await response.text();
    console.error(`❌ Erro HTTP ${response.status}: ${errorText}`);
    throw new Error(`HTTP ${response.status}: ${errorText}`);
  }
  
  return await response.json();
}

/**
 * Listar workflows existentes
 */
async function listWorkflows() {
  try {
    const response = await n8nRequest('workflows');
    return response.data || response;
  } catch (error) {
    console.error('❌ Erro ao listar workflows:', error.message);
    throw error;
  }
}

/**
 * Ativar um workflow
 */
async function activateWorkflow(workflowId) {
  try {
    await n8nRequest(`workflows/${workflowId}/activate`, 'POST');
    return true;
  } catch (error) {
    console.error(`❌ Erro ao ativar workflow ${workflowId}:`, error.message);
    return false;
  }
}

/**
 * Importar um workflow
 */
async function importWorkflow(workflowData) {
  try {
    const response = await n8nRequest('workflows', 'POST', workflowData);
    return response;
  } catch (error) {
    console.error('❌ Erro ao importar workflow:', error.message);
    throw error;
  }
}

/**
 * Deletar um workflow
 */
async function deleteWorkflow(workflowId) {
  try {
    await n8nRequest(`workflows/${workflowId}`, 'DELETE');
    return true;
  } catch (error) {
    console.error(`❌ Erro ao deletar workflow ${workflowId}:`, error.message);
    return false;
  }
}

async function main() {
  try {
    // Verificar se o arquivo do workflow existe
    const workflowPath = path.join(__dirname, 'whatsapp_connection_workflow_multi_client_with_webhook.json');
    
    if (!fs.existsSync(workflowPath)) {
      console.error('❌ Arquivo do workflow não encontrado:', workflowPath);
      process.exit(1);
    }
    
    console.log('📁 Arquivo do workflow encontrado:', workflowPath);
    
    // Ler o arquivo do workflow
    const workflowData = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));
    console.log('📋 Workflow carregado:', workflowData.name);
    
    // Listar workflows existentes
    console.log('\n📋 Listando workflows existentes...');
    const workflows = await listWorkflows();
    
    console.log(`\n📊 Encontrados ${workflows.length} workflows:`);
    workflows.forEach(workflow => {
      const status = workflow.active ? '✅ ATIVO' : '❌ INATIVO';
      console.log(`  - ${workflow.name} (${workflow.id}): ${status}`);
    });
    
    // Verificar se já existe um workflow com o mesmo nome ou webhook
    const existingWorkflow = workflows.find(w => 
      w.name === workflowData.name || 
      w.name.includes('evolution-api-multi') ||
      w.name.includes('My workflow 3')
    );
    
    if (existingWorkflow) {
      console.log(`\n⚠️ Workflow similar encontrado: ${existingWorkflow.name} (${existingWorkflow.id})`);
      console.log('🗑️ Deletando workflow existente para evitar conflitos...');
      
      const deleted = await deleteWorkflow(existingWorkflow.id);
      if (deleted) {
        console.log('✅ Workflow existente deletado com sucesso!');
      }
    }
    
    // Importar o novo workflow
    console.log('\n📥 Importando novo workflow...');
    const imported = await importWorkflow(workflowData);
    
    if (imported && imported.id) {
      console.log(`✅ Workflow importado com sucesso! ID: ${imported.id}`);
      console.log(`📝 Nome: ${imported.name}`);
      
      // Ativar o workflow
      console.log('\n🔄 Ativando workflow...');
      const activated = await activateWorkflow(imported.id);
      
      if (activated) {
        console.log('✅ Workflow ativado com sucesso!');
        console.log('\n🎉 Webhook evolution-api-multi agora está disponível em:');
        console.log(`🔗 ${N8N_URL}/webhook/evolution-api-multi/evolution-api/connection-status/:instanceName`);
      } else {
        console.log('❌ Falha ao ativar o workflow');
      }
    } else {
      console.error('❌ Falha ao importar o workflow');
      process.exit(1);
    }
    
    // Verificar o status final
    console.log('\n🔍 Verificando status final...');
    const finalWorkflows = await listWorkflows();
    const finalWorkflow = finalWorkflows.find(w => w.id === imported.id);
    
    if (finalWorkflow) {
      const status = finalWorkflow.active ? '✅ ATIVO' : '❌ INATIVO';
      console.log(`📊 Status final: ${finalWorkflow.name} - ${status}`);
    }
    
    console.log('\n🏁 Importação concluída com sucesso!');
    
  } catch (error) {
    console.error('💥 Erro durante a execução:', error);
    process.exit(1);
  }
}

// Executar o script
main().catch(error => {
  console.error('💥 Erro fatal:', error);
  process.exit(1);
});