#!/usr/bin/env node

/**
 * Script para verificar as execuções do n8n e identificar problemas
 */

const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');

// Carregar variáveis do .env
const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const match = line.match(/^([^=]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      const value = match[2].trim().replace(/^['"]|['"]$/g, '');
      if (key && value) {
        process.env[key] = value;
      }
    }
  });
}

const N8N_BASE_URL = process.env.N8N_WEBHOOK_URL || 'http://localhost:5678';
const N8N_URL = N8N_BASE_URL.replace(/\/webhook\/?$/, '');
const N8N_API_KEY = process.env.N8N_API_KEY;

console.log('🔧 Configurações:');
console.log('   N8N_URL:', N8N_URL);
console.log('   N8N_API_KEY:', N8N_API_KEY ? '✓ Configurado' : '✗ Não configurado');

async function checkN8nExecutions() {
  try {
    console.log('\n🔍 Verificando execuções recentes do n8n...');
    
    if (!N8N_API_KEY) {
      console.log('❌ N8N_API_KEY não configurado. Não é possível acessar a API do n8n.');
      return;
    }
    
    // Buscar execuções recentes
    const executionsUrl = `${N8N_URL}/api/v1/executions`;
    
    console.log('📤 Buscando execuções em:', executionsUrl);
    
    const response = await fetch(executionsUrl, {
      method: 'GET',
      headers: {
        'X-N8N-API-KEY': N8N_API_KEY,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      console.log('❌ Erro ao buscar execuções:', response.status, response.statusText);
      const errorText = await response.text();
      console.log('   Resposta:', errorText);
      return;
    }
    
    const executions = await response.json();
    
    console.log('✅ Execuções encontradas:', executions.data?.length || 0);
    
    if (executions.data && executions.data.length > 0) {
      console.log('\n📋 Últimas 5 execuções:');
      
      for (let i = 0; i < Math.min(5, executions.data.length); i++) {
        const execution = executions.data[i];
        console.log(`\n${i + 1}. Execução ${execution.id}:`);
        console.log(`   Workflow: ${execution.workflowData?.name || 'N/A'}`);
        console.log(`   Status: ${execution.finished ? (execution.stoppedAt ? 'Parado' : 'Concluído') : 'Em execução'}`);
        console.log(`   Modo: ${execution.mode}`);
        console.log(`   Iniciado: ${new Date(execution.startedAt).toLocaleString('pt-BR')}`);
        
        if (execution.stoppedAt) {
          console.log(`   Parado: ${new Date(execution.stoppedAt).toLocaleString('pt-BR')}`);
        }
        
        // Buscar detalhes da execução se for relacionada ao WhatsApp
        if (execution.workflowData?.name?.toLowerCase().includes('whatsapp') || 
            execution.workflowData?.name?.toLowerCase().includes('lembrete')) {
          
          console.log('\n   🔍 Buscando detalhes da execução WhatsApp...');
          
          const detailsUrl = `${N8N_URL}/api/v1/executions/${execution.id}`;
          
          const detailsResponse = await fetch(detailsUrl, {
            method: 'GET',
            headers: {
              'X-N8N-API-KEY': N8N_API_KEY,
              'Content-Type': 'application/json'
            }
          });
          
          if (detailsResponse.ok) {
            const details = await detailsResponse.json();
            
            console.log('   📊 Status detalhado:', details.finished ? 'Finalizado' : 'Em execução');
            
            if (details.data?.resultData?.error) {
              console.log('   ❌ Erro encontrado:', details.data.resultData.error.message);
            }
            
            // Mostrar dados dos nós se houver erros
            if (details.data?.resultData?.runData) {
              const runData = details.data.resultData.runData;
              
              for (const [nodeName, nodeData] of Object.entries(runData)) {
                if (nodeData[0]?.error) {
                  console.log(`   ❌ Erro no nó "${nodeName}":`, nodeData[0].error.message);
                }
              }
            }
          } else {
            console.log('   ❌ Erro ao buscar detalhes:', detailsResponse.status);
          }
        }
      }
    } else {
      console.log('⚠️ Nenhuma execução encontrada');
    }
    
  } catch (error) {
    console.error('💥 Erro ao verificar execuções:', error.message);
  }
}

async function checkWorkflows() {
  try {
    console.log('\n🔍 Verificando workflows ativos...');
    
    if (!N8N_API_KEY) {
      console.log('❌ N8N_API_KEY não configurado.');
      return;
    }
    
    const workflowsUrl = `${N8N_URL}/api/v1/workflows`;
    
    const response = await fetch(workflowsUrl, {
      method: 'GET',
      headers: {
        'X-N8N-API-KEY': N8N_API_KEY,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      console.log('❌ Erro ao buscar workflows:', response.status, response.statusText);
      return;
    }
    
    const workflows = await response.json();
    
    console.log('✅ Workflows encontrados:', workflows.data?.length || 0);
    
    if (workflows.data && workflows.data.length > 0) {
      console.log('\n📋 Workflows relacionados ao WhatsApp:');
      
      const whatsappWorkflows = workflows.data.filter(w => 
        w.name.toLowerCase().includes('whatsapp') || 
        w.name.toLowerCase().includes('lembrete')
      );
      
      if (whatsappWorkflows.length > 0) {
        whatsappWorkflows.forEach((workflow, index) => {
          console.log(`\n${index + 1}. ${workflow.name}:`);
          console.log(`   ID: ${workflow.id}`);
          console.log(`   Ativo: ${workflow.active ? '✅ Sim' : '❌ Não'}`);
          console.log(`   Criado: ${new Date(workflow.createdAt).toLocaleString('pt-BR')}`);
          console.log(`   Atualizado: ${new Date(workflow.updatedAt).toLocaleString('pt-BR')}`);
        });
      } else {
        console.log('⚠️ Nenhum workflow relacionado ao WhatsApp encontrado');
      }
    }
    
  } catch (error) {
    console.error('💥 Erro ao verificar workflows:', error.message);
  }
}

async function main() {
  console.log('🧪 Verificando status do n8n...');
  
  await checkWorkflows();
  await checkN8nExecutions();
  
  console.log('\n💡 Próximos passos:');
  console.log('1. Verifique se o workflow "WhatsApp Lembrete - Agenda Livre" está ativo');
  console.log('2. Se houver erros, verifique as credenciais do Supabase no n8n');
  console.log('3. Teste o workflow manualmente no n8n');
  console.log('4. Verifique se a Evolution API está configurada corretamente');
}

main().catch(error => {
  console.error('💥 Erro fatal:', error);
  process.exit(1);
});