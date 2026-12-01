#!/usr/bin/env node

/**
 * Script para verificar as execuções dos workflows WhatsApp no n8n
 */

const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');

// Carregar variáveis do .env manualmente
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

const N8N_URL = process.env.N8N_WEBHOOK_URL?.replace('/webhook/', '') || 'https://n8n.ab7digital.com.br';
const N8N_API_KEY = process.env.N8N_API_KEY;

console.log('🔍 Verificando execuções dos workflows WhatsApp...');
console.log(`🔗 N8N URL: ${N8N_URL}`);

async function checkExecutions() {
  try {
    // Buscar execuções recentes
    const response = await fetch(`${N8N_URL}/api/v1/executions?limit=10`, {
      headers: {
        'X-N8N-API-KEY': N8N_API_KEY,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const executions = await response.json();
    
    console.log(`\n📋 Últimas ${executions.data?.length || 0} execuções:`);
    
    if (executions.data && executions.data.length > 0) {
      const whatsappExecutions = executions.data.filter(exec => 
        exec.workflowData?.name?.toLowerCase().includes('whatsapp') ||
        exec.workflowData?.name?.toLowerCase().includes('confirmação') ||
        exec.workflowData?.name?.toLowerCase().includes('lembrete')
      );
      
      if (whatsappExecutions.length > 0) {
        console.log('\n📱 Execuções WhatsApp encontradas:');
        whatsappExecutions.forEach((exec, index) => {
          console.log(`\n   ${index + 1}. ${exec.workflowData?.name || 'Workflow sem nome'}`);
          console.log(`      ID: ${exec.id}`);
          console.log(`      Status: ${getStatusIcon(exec.finished)} ${exec.mode}`);
          console.log(`      Iniciado: ${new Date(exec.startedAt).toLocaleString('pt-BR')}`);
          console.log(`      Finalizado: ${exec.stoppedAt ? new Date(exec.stoppedAt).toLocaleString('pt-BR') : 'Em execução'}`);
          
          if (exec.finished === false) {
            console.log(`      ⚠️  Execução ainda em andamento`);
          } else if (exec.finished === true && !exec.data?.resultData?.error) {
            console.log(`      ✅ Execução concluída com sucesso`);
          } else if (exec.data?.resultData?.error) {
            console.log(`      ❌ Erro: ${exec.data.resultData.error.message || 'Erro desconhecido'}`);
          }
        });
        
        // Verificar detalhes da execução mais recente
        if (whatsappExecutions.length > 0) {
          await checkExecutionDetails(whatsappExecutions[0].id);
        }
        
      } else {
        console.log('   ⚠️  Nenhuma execução WhatsApp encontrada nas últimas execuções');
      }
      
    } else {
      console.log('⚠️  Nenhuma execução encontrada');
    }
    
  } catch (error) {
    console.error('❌ Erro ao verificar execuções:', error.message);
    
    if (error.message.includes('401')) {
      console.log('\n💡 Dica: Verifique se a API Key do n8n está correta');
    }
  }
}

async function checkExecutionDetails(executionId) {
  try {
    console.log(`\n🔍 Detalhes da execução ${executionId}:`);
    
    const response = await fetch(`${N8N_URL}/api/v1/executions/${executionId}`, {
      headers: {
        'X-N8N-API-KEY': N8N_API_KEY,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const execution = await response.json();
    
    if (execution.data?.resultData?.runData) {
      console.log('   📊 Nodes executados:');
      Object.keys(execution.data.resultData.runData).forEach(nodeName => {
        const nodeData = execution.data.resultData.runData[nodeName];
        const nodeRun = nodeData[0];
        
        if (nodeRun.error) {
          console.log(`      ❌ ${nodeName}: ${nodeRun.error.message}`);
        } else {
          console.log(`      ✅ ${nodeName}: Executado com sucesso`);
        }
      });
    }
    
  } catch (error) {
    console.error(`❌ Erro ao verificar detalhes da execução: ${error.message}`);
  }
}

function getStatusIcon(finished) {
  if (finished === true) return '✅';
  if (finished === false) return '⏳';
  return '❓';
}

async function main() {
  await checkExecutions();
  
  console.log('\n💡 Para testar novamente os workflows:');
  console.log('   node n8n/test-whatsapp-workflows.js');
}

main().catch(error => {
  console.error('💥 Erro fatal:', error);
  process.exit(1);
});