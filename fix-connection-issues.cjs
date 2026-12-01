#!/usr/bin/env node

// Script para corrigir problemas de conectividade
// Baseado nos resultados do teste de conectividade

const CONFIG = {
  EVOLUTION: {
    baseUrl: 'https://evo.ab7digital.com.br',
    apiKey: 'ODRlMTk3Y2YtY2VmMS00NzczLWFkYTAtODljM2ZmMDIxZTRj'
  },
  SUPABASE: {
    url: 'https://oujlbmfqsgwsxddgualz.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18'
  },
  N8N: {
    webhookUrl: 'https://n8n.ab7digital.com.br/webhook/whatsapp-connection'
  }
};

const TARGET_INSTANCE = 'agenda_livre_28d68ffa_8c29_4387_ac25_5ce9d736e3ee';
const PROFESSIONAL_ID = '9aadf839-fbc8-4805-8774-5df8a007e9b7'; // Alanna Sampaio

async function makeRequest(url, options = {}) {
  try {
    const response = await fetch(url, options);
    const data = await response.json();
    return { status: response.status, data };
  } catch (error) {
    return { status: 0, error: error.message };
  }
}

async function createEvolutionInstance() {
  console.log('🔧 === CRIANDO INSTÂNCIA NA EVOLUTION API ===');
  
  const url = `${CONFIG.EVOLUTION.baseUrl}/instance/create`;
  const options = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': CONFIG.EVOLUTION.apiKey
    },
    body: JSON.stringify({
      instanceName: TARGET_INSTANCE,
      token: CONFIG.EVOLUTION.apiKey,
      qrcode: true,
      webhook: CONFIG.N8N.webhookUrl,
      webhook_by_events: false,
      events: [
        'APPLICATION_STARTUP',
        'QRCODE_UPDATED',
        'CONNECTION_UPDATE',
        'MESSAGES_UPSERT',
        'MESSAGES_UPDATE',
        'SEND_MESSAGE'
      ]
    })
  };
  
  const result = await makeRequest(url, options);
  console.log(`📡 Status: ${result.status}`);
  
  if (result.status === 201 || result.status === 200) {
    console.log('✅ Instância criada com sucesso');
    console.log('📊 Dados:', JSON.stringify(result.data, null, 2));
    return true;
  } else {
    console.log('❌ Erro ao criar instância:', result.data || result.error);
    return false;
  }
}

async function associateProfessional() {
  console.log('\n🔧 === ASSOCIANDO PROFISSIONAL À INSTÂNCIA ===');
  
  const url = `${CONFIG.SUPABASE.url}/rest/v1/professionals`;
  const options = {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'apikey': CONFIG.SUPABASE.anonKey,
      'Authorization': `Bearer ${CONFIG.SUPABASE.anonKey}`,
      'Prefer': 'return=representation'
    },
    body: JSON.stringify({
      evolution_instance_id: TARGET_INSTANCE
    })
  };
  
  // Adicionar filtro para o profissional específico
  const urlWithFilter = `${url}?id=eq.${PROFESSIONAL_ID}`;
  
  const result = await makeRequest(urlWithFilter, options);
  console.log(`📡 Status: ${result.status}`);
  
  if (result.status === 200) {
    console.log('✅ Profissional associado com sucesso');
    console.log('📊 Dados:', JSON.stringify(result.data, null, 2));
    return true;
  } else {
    console.log('❌ Erro ao associar profissional:', result.data || result.error);
    return false;
  }
}

async function updateConnectionStatus() {
  console.log('\n🔧 === ATUALIZANDO STATUS DE CONEXÃO ===');
  
  const url = `${CONFIG.SUPABASE.url}/rest/v1/whatsapp_connection`;
  const options = {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'apikey': CONFIG.SUPABASE.anonKey,
      'Authorization': `Bearer ${CONFIG.SUPABASE.anonKey}`,
      'Prefer': 'return=representation'
    },
    body: JSON.stringify({
      status: 'connecting',
      updated_at: new Date().toISOString()
    })
  };
  
  // Adicionar filtro para a instância específica
  const urlWithFilter = `${url}?instance_name=eq.${TARGET_INSTANCE}`;
  
  const result = await makeRequest(urlWithFilter, options);
  console.log(`📡 Status: ${result.status}`);
  
  if (result.status === 200) {
    console.log('✅ Status de conexão atualizado');
    console.log('📊 Dados:', JSON.stringify(result.data, null, 2));
    return true;
  } else {
    console.log('❌ Erro ao atualizar status:', result.data || result.error);
    return false;
  }
}

async function testN8NWebhook() {
  console.log('\n🔧 === TESTANDO WEBHOOK N8N ===');
  
  const url = CONFIG.N8N.webhookUrl;
  const options = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      event: 'CONNECTION_UPDATE',
      instance: TARGET_INSTANCE,
      data: {
        state: 'connecting',
        timestamp: new Date().toISOString()
      }
    })
  };
  
  const result = await makeRequest(url, options);
  console.log(`📡 Status: ${result.status}`);
  
  if (result.status === 200 || result.status === 201) {
    console.log('✅ Webhook N8N está funcionando');
    console.log('📊 Resposta:', JSON.stringify(result.data, null, 2));
    return true;
  } else {
    console.log('❌ Webhook N8N não está funcionando:', result.data || result.error);
    return false;
  }
}

async function main() {
  console.log('🚀 === CORREÇÃO DE PROBLEMAS DE CONECTIVIDADE ===');
  console.log(`🎯 Instância alvo: ${TARGET_INSTANCE}`);
  console.log(`👤 Profissional: ${PROFESSIONAL_ID}`);
  console.log(`⏰ Iniciado em: ${new Date().toLocaleString()}\n`);
  
  const results = {
    evolutionInstance: false,
    professionalAssociation: false,
    connectionStatus: false,
    n8nWebhook: false
  };
  
  // 1. Criar instância na Evolution API
  results.evolutionInstance = await createEvolutionInstance();
  
  // 2. Associar profissional
  results.professionalAssociation = await associateProfessional();
  
  // 3. Atualizar status de conexão
  results.connectionStatus = await updateConnectionStatus();
  
  // 4. Testar webhook N8N
  results.n8nWebhook = await testN8NWebhook();
  
  // Resumo
  console.log('\n📊 === RESUMO DAS CORREÇÕES ===');
  console.log(`Criação da Instância: ${results.evolutionInstance ? '✅' : '❌'}`);
  console.log(`Associação Profissional: ${results.professionalAssociation ? '✅' : '❌'}`);
  console.log(`Status de Conexão: ${results.connectionStatus ? '✅' : '❌'}`);
  console.log(`Webhook N8N: ${results.n8nWebhook ? '✅' : '❌'}`);
  
  const successCount = Object.values(results).filter(Boolean).length;
  const totalCount = Object.keys(results).length;
  
  console.log(`\n🎯 Taxa de sucesso: ${successCount}/${totalCount} (${Math.round(successCount/totalCount*100)}%)`);
  
  if (successCount === totalCount) {
    console.log('\n🎉 Todos os problemas foram corrigidos!');
    console.log('✅ A conexão entre Evolution API, aplicação e banco de dados está estabelecida.');
  } else {
    console.log('\n⚠️  Alguns problemas ainda precisam ser resolvidos manualmente.');
  }
  
  console.log('\n✅ Correção concluída!');
}

// Executar o script
main().catch(console.error);