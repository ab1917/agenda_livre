#!/usr/bin/env node

// Script para ativar o workflow do WhatsApp no N8N
const fs = require('fs');
const path = require('path');

// Configurações do N8N
const N8N_CONFIG = {
  BASE_URL: 'https://n8n.ab7digital.com.br',
  API_KEY: 'ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd'
};

// Função para fazer requisições HTTP com API Key
async function makeRequest(url, options = {}) {
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'X-N8N-API-KEY': N8N_CONFIG.API_KEY,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...options.headers
      }
    });
    
    const data = await response.json();
    return { success: response.ok, data, status: response.status };
  } catch (error) {
    console.error('❌ Erro na requisição:', error.message);
    return { success: false, error: error.message };
  }
}

// Função para listar workflows existentes
async function listWorkflows() {
  console.log('📋 Listando workflows existentes...');
  
  const result = await makeRequest(`${N8N_CONFIG.BASE_URL}/api/v1/workflows`);
  
  if (result.success) {
    console.log(`✅ Encontrados ${result.data.data.length} workflows`);
    return result.data.data;
  } else {
    console.error('❌ Erro ao listar workflows:', result.error || result.data);
    return [];
  }
}

// Função para importar workflow
async function importWorkflow() {
  console.log('📥 Importando workflow do WhatsApp...');
  
  const workflowPath = path.join(__dirname, 'n8n', 'whatsapp_connection_workflow_multi_client.json');
  
  if (!fs.existsSync(workflowPath)) {
    console.error('❌ Arquivo do workflow não encontrado:', workflowPath);
    return null;
  }
  
  const workflowData = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));
  
  // Preparar dados para criação
  const createData = {
    name: workflowData.name || 'WhatsApp Connection Multi-Client',
    nodes: workflowData.nodes,
    connections: workflowData.connections,
    settings: workflowData.settings || {},
    active: true // Ativar imediatamente
  };
  
  const result = await makeRequest(`${N8N_CONFIG.BASE_URL}/api/v1/workflows`, {
    method: 'POST',
    body: JSON.stringify(createData)
  });
  
  if (result.success) {
    console.log('✅ Workflow importado com sucesso!');
    console.log('🆔 ID do workflow:', result.data.data.id);
    console.log('🔗 Webhook URL:', `${N8N_CONFIG.BASE_URL}/webhook/evolution-api-multi/evolution-api/connection-status/:instanceName`);
    return result.data.data;
  } else {
    console.error('❌ Erro ao importar workflow:', result.error || result.data);
    return null;
  }
}

// Função para ativar workflow existente
async function activateWorkflow(workflowId) {
  console.log(`🔄 Ativando workflow ${workflowId}...`);
  
  const result = await makeRequest(`${N8N_CONFIG.BASE_URL}/api/v1/workflows/${workflowId}/activate`, {
    method: 'POST'
  });
  
  if (result.success) {
    console.log('✅ Workflow ativado com sucesso!');
    return true;
  } else {
    console.error('❌ Erro ao ativar workflow:', result.error || result.data);
    return false;
  }
}

// Função principal
async function main() {
  console.log('🚀 Iniciando ativação do workflow N8N...');
  console.log('🔗 N8N URL:', N8N_CONFIG.BASE_URL);
  
  try {
    // Listar workflows existentes
    const workflows = await listWorkflows();
    
    // Procurar por workflow existente
    const existingWorkflow = workflows.find(w => 
      w.name.includes('WhatsApp') || 
      w.name.includes('Multi-Client') ||
      (w.nodes && w.nodes.some(n => n.webhookId === 'evolution-api-multi'))
    );
    
    if (existingWorkflow) {
      console.log('📋 Workflow existente encontrado:', existingWorkflow.name);
      console.log('🔄 Status atual:', existingWorkflow.active ? 'Ativo' : 'Inativo');
      
      if (!existingWorkflow.active) {
        await activateWorkflow(existingWorkflow.id);
      } else {
        console.log('✅ Workflow já está ativo!');
      }
    } else {
      console.log('📥 Nenhum workflow encontrado, importando novo...');
      await importWorkflow();
    }
    
    console.log('\n🎉 Processo concluído!');
    console.log('🔗 Webhook disponível em:');
    console.log(`   ${N8N_CONFIG.BASE_URL}/webhook/evolution-api-multi/evolution-api/connection-status/:instanceName`);
    
  } catch (error) {
    console.error('💥 Erro durante execução:', error.message);
    process.exit(1);
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  main();
}

module.exports = { main, listWorkflows, importWorkflow, activateWorkflow };