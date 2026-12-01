#!/usr/bin/env node

/**
 * Script para ativar workflows do n8n
 * Este script verifica e ativa os workflows necessários para WhatsApp
 */

const fs = require('fs');
const path = require('path');

// Carregar variáveis de ambiente
require('dotenv').config();

const N8N_URL = process.env.N8N_URL || 'https://n8n.ab7digital.com.br';
const N8N_API_KEY = process.env.N8N_API_KEY;

if (!N8N_API_KEY) {
  console.error('❌ N8N_API_KEY não encontrada no arquivo .env');
  console.log('💡 Adicione N8N_API_KEY=sua_api_key no arquivo .env');
  process.exit(1);
}

console.log('🔧 Ativando workflows do n8n...');
console.log('🔗 N8N URL:', N8N_URL);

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
  
  const response = await fetch(`${N8N_URL}/api/v1/${endpoint}`, options);
  
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`HTTP ${response.status}: ${errorText}`);
  }
  
  return await response.json();
}

/**
 * Listar todos os workflows
 */
async function listWorkflows() {
  try {
    const workflows = await n8nRequest('workflows');
    return workflows.da Encontrados ${workflows.data?.length || 0} workflows:`);
        
        if (workflows.data) {
            workflows.data.forEach(workflow => {
                const status = workflow.active ? '✅ ATIVO' : '❌ INATIVO';
                console.log(`  - ${workflow.name} (${workflow.id}) - ${status}`);
            });
        }
        
        return workflows.data || [];
    } catch (error) {
        console.error('❌ Erro ao listar workflows:', error.message);
        return [];
    }
}

// Função para ativar um workflow
async function activateWorkflow(workflowId, workflowName) {
    try {
        console.log(`🔄 Ativando workflow: ${workflowName}...`);
        
        const result = await makeN8nRequest(`/workflows/${workflowId}/activate`, 'POST');
        
        if (result.active) {
            console.log(`✅ Workflow "${workflowName}" ativado com sucesso!`);
            return true;
        } else {
            console.log(`⚠️ Workflow "${workflowName}" pode não ter sido ativado corretamente`);
            return false;
        }
    } catch (error) {
        console.error(`❌ Erro ao ativar workflow "${workflowName}":`, error.message);
        return false;
    }
}

// Função para importar um workflow
async function importWorkflow(workflowPath, workflowName) {
    try {
        console.log(`📥 Importando workflow: ${workflowName}...`);
        
        if (!fs.existsSync(workflowPath)) {
            console.log(`⚠️ Arquivo não encontrado: ${workflowPath}`);
            return null;
        }
        
        const workflowData = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));
        
        const result = await makeN8nRequest('/workflows', 'POST', workflowData);
        
        if (result.id) {
            console.log(`✅ Workflow "${workflowName}" importado com sucesso! ID: ${result.id}`);
            return result;
        } else {
            console.log(`❌ Erro ao importar workflow "${workflowName}"`);
            return null;
        }
    } catch (error) {
        console.error(`❌ Erro ao importar workflow "${workflowName}":`, error.message);
        return null;
    }
}

// Função principal
async function main() {
    if (!N8N_API_KEY) {
        console.log('⚠️ N8N_API_KEY não configurada. Tentando ativar workflows manualmente...');
        console.log('');
        console.log('📋 Para ativar os workflows manualmente:');
        console.log('1. Acesse: https://n8n.ab7digital.com.br');
        console.log('2. Faça login');
        console.log('3. Importe os workflows:');
        console.log('   - n8n/whatsapp-confirmation-with-email.json');
        console.log('   - n8n/whatsapp-reminder-enhanced.json (se existir)');
        console.log('4. Ative os workflows usando o toggle no canto superior direito');
        console.log('');
        return;
    }

    // Listar workflows existentes
    const workflows = await listWorkflows();
    
    // Workflows que precisam estar ativos
    const requiredWorkflows = [
        {
            name: 'Confirmação de Agendamento com Email',
            file: 'n8n/whatsapp-confirmation-with-email.json'
        },
        {
            name: 'Confirmação de Agendamento bkp',
            file: 'n8n/whatsapp-confirmation-enhanced.json'
        }
    ];
    
    console.log('');
    console.log('🔍 Verificando workflows necessários...');
    
    for (const required of requiredWorkflows) {
        const existing = workflows.find(w => 
            w.name === required.name || 
            w.name.includes('Confirmação') || 
            w.name.includes('WhatsApp')
        );
        
        if (existing) {
            if (!existing.active) {
                await activateWorkflow(existing.id, existing.name);
            } else {
                console.log(`✅ Workflow "${existing.name}" já está ativo`);
            }
        } else {
            console.log(`⚠️ Workflow "${required.name}" não encontrado. Tentando importar...`);
            const imported = await importWorkflow(required.file, required.name);
            
            if (imported) {
                await activateWorkflow(imported.id, imported.name);
            }
        }
    }
    
    console.log('');
    console.log('🎉 Processo concluído!');
    console.log('');
    console.log('📋 Próximos passos:');
    console.log('1. Verifique se os workflows estão ativos em: https://n8n.ab7digital.com.br');
    console.log('2. Configure as credenciais necessárias (SMTP, Evolution API, Supabase)');
    console.log('3. Teste um agendamento na página pública');
}

// Executar
main().catch(console.error);ta || workflows;
  } catch (error) {
    console.error('❌ Erro ao listar workflows:', error.message);
    return [];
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
    const result = await n8nRequest('workflows', 'POST', workflowData);
    return result;
  } catch (error) {
    console.error('❌ Erro ao importar workflow:', error.message);
    return null;
  }
}

/**
 * Função principal
 */
async function main() {
  try {
    // Listar workflows existentes
    console.log('📋 Listando workflows existentes...');
    const workflows = await listWorkflows();
    
    console.log(`📊 Encontrados ${workflows.length} workflows:`);
    workflows.forEach(workflow => {
      const status = workflow.active ? '✅ ATIVO' : '❌ INATIVO';
      console.log(`  - ${workflow.name} (${workflow.id}): ${status}`);
    });
    
    // Workflows que precisam estar ativos
    const requiredWorkflows = [
      'Confirmação de Agendamento',
      'Confirmação de Agendamento bkp',
      'Confirmação de Agendamento com Email',
      'WhatsApp Reminder'
    ];
    
    console.log('\n🔍 Verificando workflows necessários...');
    
    for (const requiredName of requiredWorkflows) {
      const workflow = workflows.find(w => 
        w.name === requiredName || 
        w.name.includes('Confirmação') || 
        w.name.includes('WhatsApp')
      );
      
      if (workflow) {
        if (!workflow.active) {
          console.log(`🔄 Ativando workflow: ${workflow.name}`);
          const activated = await activateWorkflow(workflow.id);
          if (activated) {
            console.log(`✅ Workflow 