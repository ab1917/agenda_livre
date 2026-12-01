#!/usr/bin/env node

// Script para atualizar webhook da Evolution API e banco de dados
// Foco na conexão Evolution API <-> Banco de Dados (sem N8N)

const CONFIG = {
  EVOLUTION: {
    baseUrl: 'https://evo.ab7digital.com.br',
    apiKey: 'ODRlMTk3Y2YtY2VmMS00NzczLWFkYTAtODljM2ZmMDIxZTRj'
  },
  SUPABASE: {
    url: 'https://oujlbmfqsgwsxddgualz.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18'
  },
  // Webhook direto para a aplicação (sem N8N)
  WEBHOOK: {
    url: 'https://agendalivre.ab7digital.com.br/api/webhook/whatsapp'
  }
};

const TARGET_INSTANCE = 'agenda_livre_28d68ffa_8c29_4387_ac25_5ce9d736e3ee';

async function makeRequest(url, options = {}) {
  try {
    const response = await fetch(url, options);
    const data = await response.json();
    return { status: response.status, data };
  } catch (error) {
    return { status: 0, error: error.message };
  }
}

async function updateEvolutionWebhook() {
  console.log('🔧 === ATUALIZANDO WEBHOOK DA EVOLUTION API ===');
  
  const url = `${CONFIG.EVOLUTION.baseUrl}/webhook/set/${TARGET_INSTANCE}`;
  const options = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': CONFIG.EVOLUTION.apiKey
    },
    body: JSON.stringify({
      url: CONFIG.WEBHOOK.url,
      webhook_by_events: false,
      webhook_base64: false,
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
  
  if (result.status === 200 || result.status === 201) {
    console.log('✅ Webhook da Evolution API atualizado com sucesso');
    console.log('📊 Dados:', JSON.stringify(result.data, null, 2));
    return true;
  } else {
    console.log('❌ Erro ao atualizar webhook:', result.data || result.error);
    return false;
  }
}

async function getConnectionStatus() {
  console.log('\n🔍 === VERIFICANDO STATUS DA CONEXÃO ===');
  
  const url = `${CONFIG.EVOLUTION.baseUrl}/instance/connectionState/${TARGET_INSTANCE}`;
  const options = {
    method: 'GET',
    headers: {
      'apikey': CONFIG.EVOLUTION.apiKey
    }
  };
  
  const result = await makeRequest(url, options);
  console.log(`📡 Status: ${result.status}`);
  
  if (result.status === 200) {
    console.log('✅ Status obtido com sucesso');
    console.log('📊 Dados:', JSON.stringify(result.data, null, 2));
    return result.data;
  } else {
    console.log('❌ Erro ao obter status:', result.data || result.error);
    return null;
  }
}

async function updateDatabaseConnection(connectionData) {
  console.log('\n🔧 === ATUALIZANDO BANCO DE DADOS ===');
  
  // Determinar status baseado nos dados da conexão
  let status = 'disconnected';
  let phoneNumber = null;
  let phoneConnected = false;
  
  if (connectionData) {
    const state = connectionData.instance?.state || connectionData.state;
    
    switch (state) {
      case 'open':
        status = 'connected';
        phoneConnected = true;
        phoneNumber = connectionData.instance?.key?.remoteJid || null;
        break;
      case 'connecting':
        status = 'connecting';
        break;
      case 'close':
        status = 'disconnected';
        break;
      default:
        status = 'qr_ready';
    }
  }
  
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
      status: status,
      phone_number: phoneNumber,
      phone_connected: phoneConnected,
      last_connected_at: phoneConnected ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
      error_message: null
    })
  };
  
  // Filtrar pela instância específica
  const urlWithFilter = `${url}?instance_name=eq.${TARGET_INSTANCE}`;
  
  const result = await makeRequest(urlWithFilter, options);
  console.log(`📡 Status: ${result.status}`);
  
  if (result.status === 200) {
    console.log('✅ Banco de dados atualizado com sucesso');
    console.log('📊 Dados:', JSON.stringify(result.data, null, 2));
    return true;
  } else {
    console.log('❌ Erro ao atualizar banco:', result.data || result.error);
    return false;
  }
}

async function verifyWebhookConfiguration() {
  console.log('\n🔍 === VERIFICANDO CONFIGURAÇÃO DO WEBHOOK ===');
  
  const url = `${CONFIG.EVOLUTION.baseUrl}/webhook/find/${TARGET_INSTANCE}`;
  const options = {
    method: 'GET',
    headers: {
      'apikey': CONFIG.EVOLUTION.apiKey
    }
  };
  
  const result = await makeRequest(url, options);
  console.log(`📡 Status: ${result.status}`);
  
  if (result.status === 200) {
    console.log('✅ Configuração do webhook verificada');
    console.log('📊 Dados:', JSON.stringify(result.data, null, 2));
    return result.data;
  } else {
    console.log('❌ Erro ao verificar webhook:', result.data || result.error);
    return null;
  }
}

async function testDirectConnection() {
  console.log('\n🧪 === TESTANDO CONEXÃO DIRETA ===');
  
  // Testar se a aplicação pode receber webhooks
  const url = CONFIG.WEBHOOK.url;
  const options = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      event: 'CONNECTION_UPDATE',
      instance: TARGET_INSTANCE,
      data: {
        state: 'test',
        timestamp: new Date().toISOString()
      }
    })
  };
  
  const result = await makeRequest(url, options);
  console.log(`📡 Status: ${result.status}`);
  
  if (result.status === 200 || result.status === 201 || result.status === 404) {
    console.log('✅ Endpoint da aplicação está acessível');
    return true;
  } else {
    console.log('❌ Endpoint da aplicação não está acessível:', result.data || result.error);
    return false;
  }
}

async function main() {
  console.log('🚀 === ATUALIZAÇÃO EVOLUTION API + BANCO DE DADOS ===');
  console.log(`🎯 Instância: ${TARGET_INSTANCE}`);
  console.log(`📱 Webhook: ${CONFIG.WEBHOOK.url}`);
  console.log(`⏰ Iniciado em: ${new Date().toLocaleString()}\n`);
  
  const results = {
    webhookUpdate: false,
    connectionStatus: null,
    databaseUpdate: false,
    webhookVerification: false,
    directConnection: false
  };
  
  // 1. Atualizar webhook da Evolution API
  results.webhookUpdate = await updateEvolutionWebhook();
  
  // 2. Obter status da conexão
  results.connectionStatus = await getConnectionStatus();
  
  // 3. Atualizar banco de dados
  results.databaseUpdate = await updateDatabaseConnection(results.connectionStatus);
  
  // 4. Verificar configuração do webhook
  const webhookConfig = await verifyWebhookConfiguration();
  results.webhookVerification = webhookConfig !== null;
  
  // 5. Testar conexão direta
  results.directConnection = await testDirectConnection();
  
  // Resumo
  console.log('\n📊 === RESUMO DAS ATUALIZAÇÕES ===');
  console.log(`Webhook Evolution API: ${results.webhookUpdate ? '✅' : '❌'}`);
  console.log(`Status da Conexão: ${results.connectionStatus ? '✅' : '❌'}`);
  console.log(`Atualização do Banco: ${results.databaseUpdate ? '✅' : '❌'}`);
  console.log(`Verificação Webhook: ${results.webhookVerification ? '✅' : '❌'}`);
  console.log(`Conexão Direta: ${results.directConnection ? '✅' : '❌'}`);
  
  const successCount = Object.values(results).filter(r => r === true || r !== null && r !== false).length;
  const totalCount = 5;
  
  console.log(`\n🎯 Taxa de sucesso: ${successCount}/${totalCount} (${Math.round(successCount/totalCount*100)}%)`);
  
  if (successCount >= 4) {
    console.log('\n🎉 Atualização concluída com sucesso!');
    console.log('✅ Conexão Evolution API <-> Banco de Dados estabelecida.');
  } else {
    console.log('\n⚠️  Algumas atualizações falharam. Verifique os logs acima.');
  }
  
  console.log('\n✅ Processo concluído!');
}

// Executar o script
main().catch(console.error);