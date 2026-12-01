// Script para buscar logs detalhados das execuções do n8n
// Foca nas execuções de madrugada quando os lembretes deveriam ter sido enviados

import dotenv from 'dotenv';
import fetch from 'node-fetch';

dotenv.config();

const N8N_URL = process.env.VITE_N8N_URL || 'https://n8n.ab7digital.com.br';
const N8N_API_KEY = process.env.VITE_N8N_API_KEY;

async function fetchExecutionLogs() {
  console.log('🔍 BUSCANDO LOGS DETALHADOS DAS EXECUÇÕES DO N8N\n');
  console.log('=' .repeat(70));
  
  if (!N8N_API_KEY) {
    console.error('❌ N8N_API_KEY não configurada');
    return;
  }
  
  console.log(`\n📡 URL: ${N8N_URL}`);
  console.log(`🔑 API Key: ${N8N_API_KEY.substring(0, 15)}...`);
  
  try {
    // Tentar diferentes métodos de autenticação
    const authMethods = [
      {
        name: 'X-N8N-API-KEY header',
        headers: {
          'X-N8N-API-KEY': N8N_API_KEY,
          'Accept': 'application/json'
        }
      },
      {
        name: 'Authorization Bearer',
        headers: {
          'Authorization': `Bearer ${N8N_API_KEY}`,
          'Accept': 'application/json'
        }
      },
      {
        name: 'API-KEY header',
        headers: {
          'API-KEY': N8N_API_KEY,
          'Accept': 'application/json'
        }
      }
    ];
    
    let workflowsData = null;
    let successfulAuth = null;
    
    // Tentar cada método de autenticação
    for (const method of authMethods) {
      console.log(`\n🔐 Tentando autenticação: ${method.name}`);
      
      const response = await fetch(`${N8N_URL}/api/v1/workflows`, {
        headers: method.headers
      });
      
      console.log(`   Status: ${response.status} ${response.statusText}`);
      
      if (response.ok) {
        workflowsData = await response.json();
        successfulAuth = method;
        console.log(`   ✅ Autenticação bem-sucedida!`);
        break;
      } else {
        const errorText = await response.text();
        console.log(`   ❌ Falhou: ${errorText.substring(0, 100)}`);
      }
    }
    
    if (!workflowsData || !successfulAuth) {
      console.error('\n❌ Nenhum método de autenticação funcionou');
      console.log('\n📝 Possíveis soluções:');
      console.log('   1. Verificar se a API Key está correta no .env');
      console.log('   2. Verificar se a API está habilitada no n8n');
      console.log('   3. Acessar manualmente: https://n8n.ab7digital.com.br');
      return;
    }
    
    console.log(`\n\n📋 WORKFLOWS ENCONTRADOS: ${workflowsData.data?.length || 0}`);
    
    // Procurar workflow de lembretes
    const reminderWorkflow = workflowsData.data?.find(w => 
      w.name.toLowerCase().includes('lembrete') || 
      w.name.toLowerCase().includes('reminder')
    );
    
    if (!reminderWorkflow) {
      console.log('\n❌ Workflow de lembretes não encontrado');
      console.log('\nWorkflows disponíveis:');
      workflowsData.data?.forEach(w => {
        console.log(`   • ${w.name} (ID: ${w.id})`);
      });
      return;
    }
    
    console.log(`\n✅ Workflow encontrado: ${reminderWorkflow.name}`);
    console.log(`   ID: ${reminderWorkflow.id}`);
    console.log(`   Ativo: ${reminderWorkflow.active}`);
    
    // Buscar execuções
    console.log(`\n\n📊 BUSCANDO EXECUÇÕES...`);
    
    const executionsResponse = await fetch(
      `${N8N_URL}/api/v1/executions?workflowId=${reminderWorkflow.id}&limit=50`,
      { headers: successfulAuth.headers }
    );
    
    if (!executionsResponse.ok) {
      console.error(`❌ Erro ao buscar execuções: ${executionsResponse.status}`);
      return;
    }
    
    const executionsData = await executionsResponse.json();
    const executions = executionsData.data || [];
    
    console.log(`✅ ${executions.length} execução(ões) encontrada(s)\n`);
    
    // Filtrar execuções de madrugada (01:00-07:00)
    const targetExecutions = executions.filter(exec => {
      const execTime = new Date(exec.startedAt);
      const hour = execTime.getHours();
      return hour >= 1 && hour <= 7;
    });
    
    console.log(`🌙 Execuções de madrugada (01:00-07:00): ${targetExecutions.length}`);
    
    if (targetExecutions.length === 0) {
      console.log('\n⚠️ PROBLEMA: Nenhuma execução de madrugada encontrada!');
      console.log('   Isso explica por que os lembretes não foram enviados.');
      console.log('\n   Possíveis causas:');
      console.log('   1. Workflow foi ativado apenas depois das 07:00');
      console.log('   2. Servidor n8n estava offline de madrugada');
      console.log('   3. Trigger não estava funcionando');
      
      console.log('\n📋 Últimas 10 execuções:');
      executions.slice(0, 10).forEach(exec => {
        const time = new Date(exec.startedAt).toLocaleString('pt-BR');
        console.log(`   • ${time} - ${exec.status}`);
      });
      
      return;
    }
    
    // Analisar execuções de madrugada
    console.log(`\n\n🔍 ANÁLISE DETALHADA DAS EXECUÇÕES DE MADRUGADA:\n`);
    
    for (const exec of targetExecutions) {
      const execTime = new Date(exec.startedAt);
      console.log(`\n${'='.repeat(70)}`);
      console.log(`⏰ Execução: ${execTime.toLocaleString('pt-BR')}`);
      console.log(`   ID: ${exec.id}`);
      console.log(`   Status: ${exec.status}`);
      console.log(`   Modo: ${exec.mode}`);
      console.log(`   Duração: ${exec.stoppedAt ? ((new Date(exec.stoppedAt) - new Date(exec.startedAt)) / 1000).toFixed(2) + 's' : 'N/A'}`);
      
      // Buscar detalhes da execução
      const detailsResponse = await fetch(
        `${N8N_URL}/api/v1/executions/${exec.id}`,
        { headers: successfulAuth.headers }
      );
      
      if (!detailsResponse.ok) {
        console.log(`   ❌ Não foi possível buscar detalhes`);
        continue;
      }
      
      const details = await detailsResponse.json();
      
      // Analisar nós executados
      if (details.data?.resultData?.runData) {
        const runData = details.data.resultData.runData;
        const nodes = Object.keys(runData);
        
        console.log(`\n   📋 Nós executados: ${nodes.length}`);
        
        for (const nodeName of nodes) {
          const nodeData = runData[nodeName];
          const nodeRuns = nodeData[0]; // Primeira execução do nó
          
          if (!nodeRuns) continue;
          
          const itemsCount = nodeRuns.data?.main?.[0]?.length || 0;
          const hasError = nodeRuns.error;
          
          console.log(`\n      • ${nodeName}`);
          console.log(`        Items: ${itemsCount}`);
          
          if (hasError) {
            console.log(`        ❌ ERRO: ${hasError.message}`);
          } else if (itemsCount === 0) {
            console.log(`        ⚠️ Nenhum item processado (fluxo parou aqui)`);
          } else {
            console.log(`        ✅ Processou ${itemsCount} item(s)`);
          }
          
          // Mostrar dados relevantes de nós específicos
          if (nodeName.includes('Filtrar Agendamentos')) {
            console.log(`        📊 Agendamentos filtrados para lembrete: ${itemsCount}`);
          }
          
          if (nodeName.includes('Verificar Plano')) {
            if (hasError) {
              console.log(`        🚫 BLOQUEADO: ${hasError.message}`);
            }
          }
          
          if (nodeName.includes('Enviar WhatsApp') || nodeName.includes('Enviar Email')) {
            console.log(`        📤 Tentou enviar: ${itemsCount} mensagem(ns)`);
          }
          
          if (nodeName.includes('Registrar Log')) {
            console.log(`        📝 Registrou: ${itemsCount} log(s)`);
          }
        }
      }
      
      // Verificar se houve erro geral
      if (details.data?.resultData?.error) {
        console.log(`\n   ❌ ERRO GERAL: ${details.data.resultData.error.message}`);
      }
    }
    
    console.log(`\n\n${'='.repeat(70)}`);
    console.log('\n📝 CONCLUSÃO:\n');
    
    if (targetExecutions.length > 0) {
      console.log(`✅ Workflow executou ${targetExecutions.length} vez(es) de madrugada`);
      console.log('   Verifique os logs acima para identificar onde o fluxo parou');
      console.log('\n   Pontos de atenção:');
      console.log('   • Nós com 0 items = fluxo parou ali');
      console.log('   • Erros no nó "Verificar Plano" = profissional com plano FREE');
      console.log('   • Nó "Enviar WhatsApp/Email" não executou = problema anterior no fluxo');
    }
    
  } catch (error) {
    console.error('\n❌ Erro ao buscar logs:', error.message);
    console.error('\nDetalhes:', error);
  }
}

fetchExecutionLogs()
  .then(() => {
    console.log('\n✅ Análise concluída!');
    process.exit(0);
  })
  .catch(error => {
    console.error('\n❌ Erro:', error);
    process.exit(1);
  });
