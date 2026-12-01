// Script para verificar o status do workflow de lembretes no n8n

import dotenv from 'dotenv';
import fetch from 'node-fetch';

dotenv.config();

const N8N_URL = process.env.VITE_N8N_URL || 'https://n8n.ab7digital.com.br';
const N8N_API_KEY = process.env.VITE_N8N_API_KEY;

async function checkWorkflowStatus() {
  console.log('🔍 VERIFICANDO STATUS DO WORKFLOW NO N8N\n');
  console.log('=' .repeat(60));
  
  if (!N8N_API_KEY) {
    console.error('❌ N8N_API_KEY não configurada no .env');
    return;
  }
  
  console.log(`\n📡 URL do n8n: ${N8N_URL}`);
  console.log(`🔑 API Key: ${N8N_API_KEY.substring(0, 10)}...`);
  
  try {
    // 1. Listar todos os workflows
    console.log('\n\n📋 1. LISTANDO WORKFLOWS:');
    const workflowsResponse = await fetch(`${N8N_URL}/api/v1/workflows`, {
      headers: {
        'X-N8N-API-KEY': N8N_API_KEY,
        'Accept': 'application/json'
      }
    });
    
    if (!workflowsResponse.ok) {
      console.error(`❌ Erro ao buscar workflows: ${workflowsResponse.status} ${workflowsResponse.statusText}`);
      const errorText = await workflowsResponse.text();
      console.error('Resposta:', errorText);
      return;
    }
    
    const workflows = await workflowsResponse.json();
    console.log(`✅ ${workflows.data?.length || 0} workflow(s) encontrado(s)`);
    
    // 2. Procurar pelo workflow de lembretes
    const reminderWorkflow = workflows.data?.find(w => 
      w.name.toLowerCase().includes('lembrete') || 
      w.name.toLowerCase().includes('reminder')
    );
    
    if (!reminderWorkflow) {
      console.log('\n⚠️ PROBLEMA: Workflow de lembretes não encontrado!');
      console.log('\nWorkflows disponíveis:');
      workflows.data?.forEach(w => {
        console.log(`   • ${w.name} (ID: ${w.id}) - Ativo: ${w.active}`);
      });
      return;
    }
    
    console.log(`\n\n📝 2. DETALHES DO WORKFLOW DE LEMBRETES:`);
    console.log(`   Nome: ${reminderWorkflow.name}`);
    console.log(`   ID: ${reminderWorkflow.id}`);
    console.log(`   Ativo: ${reminderWorkflow.active ? '✅ SIM' : '❌ NÃO'}`);
    console.log(`   Criado em: ${reminderWorkflow.createdAt}`);
    console.log(`   Atualizado em: ${reminderWorkflow.updatedAt}`);
    
    if (!reminderWorkflow.active) {
      console.log('\n⚠️ PROBLEMA ENCONTRADO: Workflow está INATIVO!');
      console.log('\n📝 SOLUÇÃO:');
      console.log('   1. Acesse o n8n: https://n8n.ab7digital.com.br');
      console.log('   2. Abra o workflow "Lembrete de Agendamento"');
      console.log('   3. Clique no botão "Active" para ativar');
      console.log('   4. Verifique se o trigger "Executar a cada 30 minutos" está configurado');
      return;
    }
    
    // 3. Buscar execuções recentes
    console.log(`\n\n📊 3. EXECUÇÕES RECENTES (ÚLTIMAS 24H):`);
    const executionsResponse = await fetch(
      `${N8N_URL}/api/v1/executions?workflowId=${reminderWorkflow.id}&limit=10`,
      {
        headers: {
          'X-N8N-API-KEY': N8N_API_KEY,
          'Accept': 'application/json'
        }
      }
    );
    
    if (!executionsResponse.ok) {
      console.error(`❌ Erro ao buscar execuções: ${executionsResponse.status}`);
      return;
    }
    
    const executions = await executionsResponse.json();
    
    if (!executions.data || executions.data.length === 0) {
      console.log('⚠️ PROBLEMA: Nenhuma execução encontrada nas últimas 24h!');
      console.log('\nPossíveis causas:');
      console.log('   • Workflow foi ativado recentemente');
      console.log('   • Trigger não está funcionando');
      console.log('   • n8n pode estar com problemas');
      return;
    }
    
    console.log(`✅ ${executions.data.length} execução(ões) encontrada(s)`);
    
    // Mostrar últimas 5 execuções
    for (const exec of executions.data.slice(0, 5)) {
      const status = exec.finished ? 
        (exec.status === 'success' ? '✅ Sucesso' : '❌ Erro') : 
        '⏳ Em execução';
      
      console.log(`\n   ${exec.startedAt}`);
      console.log(`   Status: ${status}`);
      console.log(`   Modo: ${exec.mode}`);
      console.log(`   ID: ${exec.id}`);
      
      if (exec.status === 'error' && exec.data) {
        console.log(`   Erro: ${exec.data.resultData?.error?.message || 'Erro desconhecido'}`);
      }
    }
    
    // 4. Verificar última execução
    const lastExecution = executions.data[0];
    const lastExecutionTime = new Date(lastExecution.startedAt);
    const now = new Date();
    const minutesSinceLastExecution = (now - lastExecutionTime) / (1000 * 60);
    
    console.log(`\n\n⏰ 4. ÚLTIMA EXECUÇÃO:`);
    console.log(`   Há ${Math.round(minutesSinceLastExecution)} minutos`);
    console.log(`   Status: ${lastExecution.status}`);
    
    if (minutesSinceLastExecution > 35) {
      console.log('\n⚠️ ATENÇÃO: Última execução foi há mais de 35 minutos!');
      console.log('   O workflow deveria executar a cada 30 minutos.');
      console.log('   Possível problema com o trigger ou n8n.');
    }
    
    // 5. Resumo final
    console.log('\n\n' + '='.repeat(60));
    console.log('📝 RESUMO:\n');
    
    if (reminderWorkflow.active && minutesSinceLastExecution <= 35) {
      console.log('✅ Workflow está ATIVO e EXECUTANDO normalmente');
      console.log('\nSe os lembretes não estão sendo enviados, verifique:');
      console.log('   • Agendamentos estão na janela de tempo correta (8h antes)');
      console.log('   • Profissionais têm plano START ou superior');
      console.log('   • Conexões WhatsApp estão ativas');
      console.log('   • Configurações de lembrete estão ativas');
    } else if (!reminderWorkflow.active) {
      console.log('❌ PROBLEMA: Workflow está INATIVO');
      console.log('\n📝 AÇÃO NECESSÁRIA: Ativar o workflow no n8n');
    } else if (minutesSinceLastExecution > 35) {
      console.log('⚠️ PROBLEMA: Workflow não está executando regularmente');
      console.log('\n📝 AÇÃO NECESSÁRIA: Verificar trigger e status do n8n');
    }
    
    console.log('\n' + '='.repeat(60));
    
  } catch (error) {
    console.error('\n❌ Erro ao verificar workflow:', error.message);
    console.error('\nDetalhes:', error);
  }
}

checkWorkflowStatus()
  .then(() => {
    console.log('\n✅ Verificação concluída!');
    process.exit(0);
  })
  .catch(error => {
    console.error('\n❌ Erro na verificação:', error);
    process.exit(1);
  });
