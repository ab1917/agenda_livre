#!/usr/bin/env node

const fetch = require('node-fetch');
require('dotenv').config();

console.log('🔗 Configurando Webhooks da Evolution API...');
console.log('=' .repeat(50));

// Configurações
const EVOLUTION_API_URL = process.env.EVOLUTION_API_URL;
const EVOLUTION_API_KEY = process.env.EVOLUTION_API_KEY;
const WEBHOOK_BASE_URL = process.env.VITE_APP_URL || 'https://agendalivre.ab7digital.com.br';

// Eventos que queremos monitorar
const WEBHOOK_EVENTS = [
  'QRCODE_UPDATED',
  'CONNECTION_UPDATE',
  'MESSAGES_UPSERT',
  'MESSAGES_UPDATE',
  'MESSAGES_DELETE',
  'SEND_MESSAGE',
  'CONTACTS_UPSERT',
  'CONTACTS_UPDATE',
  'CHATS_UPSERT',
  'CHATS_UPDATE',
  'CHATS_DELETE',
  'PRESENCE_UPDATE'
];

// Função para fazer requisições à Evolution API
async function evolutionApiRequest(endpoint, method = 'GET', body = null) {
  try {
    const options = {
      method,
      headers: {
        'apikey': EVOLUTION_API_KEY,
        'Content-Type': 'application/json'
      }
    };
    
    if (body) {
      options.body = JSON.stringify(body);
    }
    
    const response = await fetch(`${EVOLUTION_API_URL}${endpoint}`, options);
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error(`❌ Erro na requisição ${method} ${endpoint}:`, error.message);
    throw error;
  }
}

// Função para listar todas as instâncias
async function listInstances() {
  try {
    console.log('\n📋 Listando instâncias existentes...');
    const instances = await evolutionApiRequest('/manager/fetchInstances');
    
    if (instances && instances.length > 0) {
      console.log(`✅ Encontradas ${instances.length} instâncias:`);
      instances.forEach((instance, index) => {
        console.log(`   ${index + 1}. ${instance.instanceName} - Status: ${instance.status || 'N/A'}`);
      });
      return instances;
    } else {
      console.log('ℹ️  Nenhuma instância encontrada');
      return [];
    }
  } catch (error) {
    console.error('❌ Erro ao listar instâncias:', error.message);
    return [];
  }
}

// Função para configurar webhook para uma instância específica
async function configureWebhookForInstance(instanceName) {
  try {
    console.log(`\n🔗 Configurando webhook para instância: ${instanceName}`);
    
    const webhookUrl = `${WEBHOOK_BASE_URL}/api/evolution-api/connection-status/${instanceName}`;
    
    const webhookConfig = {
      enabled: true,
      url: webhookUrl,
      webhookByEvents: false,
      webhookBase64: false,
      events: WEBHOOK_EVENTS
    };
    
    console.log(`📡 URL do webhook: ${webhookUrl}`);
    console.log(`📋 Eventos: ${WEBHOOK_EVENTS.join(', ')}`);
    
    const result = await evolutionApiRequest(
      `/webhook/set/${instanceName}`,
      'POST',
      webhookConfig
    );
    
    console.log(`✅ Webhook configurado com sucesso para ${instanceName}`);
    return result;
  } catch (error) {
    console.error(`❌ Erro ao configurar webhook para ${instanceName}:`, error.message);
    throw error;
  }
}

// Função para verificar webhook de uma instância
async function checkWebhookForInstance(instanceName) {
  try {
    console.log(`\n🔍 Verificando webhook para instância: ${instanceName}`);
    
    const webhook = await evolutionApiRequest(`/webhook/find/${instanceName}`);
    
    if (webhook && webhook.url) {
      console.log(`✅ Webhook encontrado:`);
      console.log(`   URL: ${webhook.url}`);
      console.log(`   Habilitado: ${webhook.enabled ? 'Sim' : 'Não'}`);
      console.log(`   Eventos: ${webhook.events ? webhook.events.join(', ') : 'N/A'}`);
      return webhook;
    } else {
      console.log(`ℹ️  Nenhum webhook configurado para ${instanceName}`);
      return null;
    }
  } catch (error) {
    console.error(`❌ Erro ao verificar webhook para ${instanceName}:`, error.message);
    return null;
  }
}

// Função para configurar webhook global (fallback)
async function configureGlobalWebhook() {
  try {
    console.log('\n🌐 Configurando webhook global...');
    
    const webhookUrl = `${WEBHOOK_BASE_URL}/api/evolution-api/connection-status/global`;
    
    const webhookConfig = {
      enabled: true,
      url: webhookUrl,
      webhookByEvents: false,
      webhookBase64: false,
      events: WEBHOOK_EVENTS
    };
    
    const result = await evolutionApiRequest(
      '/webhook/set/global',
      'POST',
      webhookConfig
    );
    
    console.log('✅ Webhook global configurado com sucesso');
    return result;
  } catch (error) {
    console.error('❌ Erro ao configurar webhook global:', error.message);
    throw error;
  }
}

// Função principal
async function main() {
  try {
    // Verificar variáveis de ambiente
    if (!EVOLUTION_API_URL || !EVOLUTION_API_KEY) {
      console.error('❌ Variáveis de ambiente faltando:');
      if (!EVOLUTION_API_URL) console.error('   - EVOLUTION_API_URL');
      if (!EVOLUTION_API_KEY) console.error('   - EVOLUTION_API_KEY');
      process.exit(1);
    }
    
    console.log(`🔗 Evolution API: ${EVOLUTION_API_URL}`);
    console.log(`🌐 Base URL: ${WEBHOOK_BASE_URL}`);
    
    // Listar instâncias existentes
    const instances = await listInstances();
    
    // Configurar webhook para cada instância
    if (instances.length > 0) {
      console.log('\n🔧 Configurando webhooks para instâncias existentes...');
      
      for (const instance of instances) {
        try {
          await configureWebhookForInstance(instance.instanceName);
          
          // Verificar se foi configurado corretamente
          await new Promise(resolve => setTimeout(resolve, 1000)); // Aguardar 1 segundo
          await checkWebhookForInstance(instance.instanceName);
        } catch (error) {
          console.error(`❌ Falha ao configurar ${instance.instanceName}:`, error.message);
        }
      }
    }
    
    // Configurar webhook global como fallback
    try {
      await configureGlobalWebhook();
    } catch (error) {
      console.log('ℹ️  Webhook global não pôde ser configurado (pode não ser suportado)');
    }
    
    console.log('\n' + '=' .repeat(50));
    console.log('✅ Configuração de webhooks concluída!');
    console.log('\n📋 Próximos passos:');
    console.log('1. Iniciar o servidor API: npm run server');
    console.log('2. Testar criação de nova instância no painel admin');
    console.log('3. Verificar logs do servidor para webhooks recebidos');
    
  } catch (error) {
    console.error('❌ Erro durante a configuração:', error.message);
    process.exit(1);
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  main();
}

module.exports = {
  main,
  listInstances,
  configureWebhookForInstance,
  checkWebhookForInstance,
  configureGlobalWebhook
};