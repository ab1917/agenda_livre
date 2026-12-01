#!/usr/bin/env node

// Script para configurar webhook automático da Evolution API
// Configura a Evolution API para enviar eventos para nossa Edge Function
// Garantindo sincronização em tempo real

const CONFIG = {
  EVOLUTION: {
    baseUrl: 'https://evo.ab7digital.com.br',
    apiKey: 'ODRlMTk3Y2YtY2VmMS00NzczLWFkYTAtODljM2ZmMDIxZTRj'
  },
  SUPABASE: {
    url: 'https://oujlbmfqsgwsxddgualz.supabase.co',
    // URL da nossa Edge Function de auto-sync
    webhookUrl: 'https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/whatsapp-auto-sync'
  },
  WEBHOOK: {
    // Eventos que queremos receber
    events: [
      'connection.update',
      'qrcode.updated',
      'status.instance',
      'messages.upsert'
    ],
    // Configurações do webhook
    webhookByEvents: true,
    webhookBase64: false
  }
};

const TARGET_INSTANCE = 'agenda_livre_28d68ffa_8c29_4387_ac25_5ce9d736e3ee';

// Função para fazer requisições HTTP
async function makeRequest(url, options = {}) {
  try {
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    });

    const data = await response.text();
    let jsonData;
    try {
      jsonData = JSON.parse(data);
    } catch {
      jsonData = data;
    }

    return {
      success: response.ok,
      status: response.status,
      data: jsonData
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

// Verificar se a instância existe
async function checkInstance() {
  console.log('🔍 Verificando se a instância existe...');
  
  const result = await makeRequest(
    `${CONFIG.EVOLUTION.baseUrl}/instance/connectionState/${TARGET_INSTANCE}`,
    {
      method: 'GET',
      headers: {
        'apikey': CONFIG.EVOLUTION.apiKey
      }
    }
  );

  if (result.success) {
    console.log(`✅ Instância encontrada: ${TARGET_INSTANCE}`);
    console.log(`📱 Status: ${result.data.state}`);
    return true;
  }

  console.log('❌ Instância não encontrada:', result.error || result.status);
  return false;
}

// Verificar configuração atual do webhook
async function getCurrentWebhookConfig() {
  console.log('🔍 Verificando configuração atual do webhook...');
  
  const result = await makeRequest(
    `${CONFIG.EVOLUTION.baseUrl}/webhook/find/${TARGET_INSTANCE}`,
    {
      method: 'GET',
      headers: {
        'apikey': CONFIG.EVOLUTION.apiKey
      }
    }
  );

  if (result.success && result.data) {
    console.log('📋 Configuração atual do webhook:');
    console.log(`   URL: ${result.data.url || 'Não configurado'}`);
    console.log(`   Eventos: ${result.data.events ? result.data.events.join(', ') : 'Nenhum'}`);
    console.log(`   Por eventos: ${result.data.webhookByEvents || false}`);
    return result.data;
  }

  console.log('ℹ️ Nenhuma configuração de webhook encontrada');
  return null;
}

// Configurar webhook
async function configureWebhook() {
  console.log('🔧 Configurando webhook automático...');
  console.log(`📡 URL do webhook: ${CONFIG.SUPABASE.webhookUrl}`);
  console.log(`📋 Eventos: ${CONFIG.WEBHOOK.events.join(', ')}`);
  
  const webhookConfig = {
    url: CONFIG.SUPABASE.webhookUrl,
    events: CONFIG.WEBHOOK.events,
    webhookByEvents: CONFIG.WEBHOOK.webhookByEvents,
    webhookBase64: CONFIG.WEBHOOK.webhookBase64
  };

  const result = await makeRequest(
    `${CONFIG.EVOLUTION.baseUrl}/webhook/set/${TARGET_INSTANCE}`,
    {
      method: 'POST',
      headers: {
        'apikey': CONFIG.EVOLUTION.apiKey
      },
      body: JSON.stringify(webhookConfig)
    }
  );

  if (result.success) {
    console.log('✅ Webhook configurado com sucesso!');
    console.log('📊 Resposta:', JSON.stringify(result.data, null, 2));
    return true;
  }

  console.log('❌ Erro ao configurar webhook:', result.error || result.status);
  console.log('📊 Resposta:', JSON.stringify(result.data, null, 2));
  return false;
}

// Testar webhook
async function testWebhook() {
  console.log('🧪 Testando webhook...');
  
  // Enviar evento de teste para nossa Edge Function
  const testEvent = {
    event: 'test.webhook',
    instance: TARGET_INSTANCE,
    data: {
      message: 'Teste de webhook automático',
      timestamp: new Date().toISOString()
    },
    date_time: new Date().toISOString(),
    sender: 'configure-auto-webhook',
    server_url: CONFIG.EVOLUTION.baseUrl
  };

  const result = await makeRequest(
    CONFIG.SUPABASE.webhookUrl,
    {
      method: 'POST',
      headers: {
        'x-evolution-key': CONFIG.EVOLUTION.apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testEvent)
    }
  );

  if (result.success) {
    console.log('✅ Teste de webhook bem-sucedido!');
    console.log('📊 Resposta:', JSON.stringify(result.data, null, 2));
    return true;
  }

  console.log('❌ Falha no teste de webhook:', result.error || result.status);
  console.log('📊 Resposta:', JSON.stringify(result.data, null, 2));
  return false;
}

// Verificar se a Edge Function está funcionando
async function checkEdgeFunction() {
  console.log('🔍 Verificando se a Edge Function está ativa...');
  
  const result = await makeRequest(
    CONFIG.SUPABASE.webhookUrl,
    {
      method: 'GET'
    }
  );

  if (result.success || result.status === 405) {
    // 405 Method Not Allowed é esperado para GET em uma função POST
    console.log('✅ Edge Function está ativa e respondendo');
    return true;
  }

  console.log('❌ Edge Function não está respondendo:', result.error || result.status);
  console.log('💡 Certifique-se de que a função foi deployada:');
  console.log('   supabase functions deploy whatsapp-auto-sync');
  return false;
}

// Remover webhook existente (se necessário)
async function removeExistingWebhook() {
  console.log('🗑️ Removendo configuração de webhook existente...');
  
  const result = await makeRequest(
    `${CONFIG.EVOLUTION.baseUrl}/webhook/set/${TARGET_INSTANCE}`,
    {
      method: 'DELETE',
      headers: {
        'apikey': CONFIG.EVOLUTION.apiKey
      }
    }
  );

  if (result.success || result.status === 404) {
    console.log('✅ Webhook removido (ou não existia)');
    return true;
  }

  console.log('⚠️ Erro ao remover webhook:', result.error || result.status);
  return false;
}

// Função principal
async function main() {
  console.log('🚀 === CONFIGURAÇÃO AUTOMÁTICA DE WEBHOOK ===');
  console.log(`🎯 Instância: ${TARGET_INSTANCE}`);
  console.log(`📡 Webhook URL: ${CONFIG.SUPABASE.webhookUrl}`);
  console.log(`⏰ Iniciado em: ${new Date().toLocaleString()}\n`);
  
  const results = {
    instanceCheck: false,
    edgeFunctionCheck: false,
    currentConfig: null,
    webhookRemoval: false,
    webhookConfiguration: false,
    webhookTest: false
  };
  
  try {
    // 1. Verificar se a instância existe
    results.instanceCheck = await checkInstance();
    if (!results.instanceCheck) {
      console.log('❌ Não é possível continuar sem a instância');
      return;
    }
    
    // 2. Verificar se a Edge Function está funcionando
    results.edgeFunctionCheck = await checkEdgeFunction();
    if (!results.edgeFunctionCheck) {
      console.log('⚠️ Edge Function não está respondendo, mas continuando...');
    }
    
    // 3. Verificar configuração atual
    results.currentConfig = await getCurrentWebhookConfig();
    
    // 4. Remover webhook existente se necessário
    if (results.currentConfig) {
      results.webhookRemoval = await removeExistingWebhook();
      // Aguardar um pouco após remoção
      await new Promise(resolve => setTimeout(resolve, 2000));
    } else {
      results.webhookRemoval = true;
    }
    
    // 5. Configurar novo webhook
    if (results.webhookRemoval) {
      results.webhookConfiguration = await configureWebhook();
      
      // Aguardar um pouco após configuração
      await new Promise(resolve => setTimeout(resolve, 3000));
    }
    
    // 6. Testar webhook
    if (results.webhookConfiguration && results.edgeFunctionCheck) {
      results.webhookTest = await testWebhook();
    }
    
    // Verificar configuração final
    console.log('\n🔍 Verificando configuração final...');
    const finalConfig = await getCurrentWebhookConfig();
    
    // Resumo
    console.log('\n📊 === RESUMO DA CONFIGURAÇÃO ===');
    console.log(`Verificação da instância: ${results.instanceCheck ? '✅' : '❌'}`);
    console.log(`Edge Function ativa: ${results.edgeFunctionCheck ? '✅' : '❌'}`);
    console.log(`Remoção de webhook anterior: ${results.webhookRemoval ? '✅' : '❌'}`);
    console.log(`Configuração do webhook: ${results.webhookConfiguration ? '✅' : '❌'}`);
    console.log(`Teste do webhook: ${results.webhookTest ? '✅' : '❌'}`);
    
    if (finalConfig) {
      console.log('\n📋 Configuração final:');
      console.log(`   URL: ${finalConfig.url}`);
      console.log(`   Eventos: ${finalConfig.events ? finalConfig.events.join(', ') : 'Nenhum'}`);
      console.log(`   Por eventos: ${finalConfig.webhookByEvents}`);
    }
    
    const successRate = Object.values(results).filter(r => r === true).length;
    const totalChecks = Object.keys(results).length - 1; // -1 para currentConfig
    
    console.log(`\n📈 Taxa de sucesso: ${successRate}/${totalChecks} (${Math.round(successRate/totalChecks*100)}%)`);
    
    if (results.webhookConfiguration) {
      console.log('\n🎉 CONFIGURAÇÃO CONCLUÍDA COM SUCESSO!');
      console.log('✅ Webhook automático configurado');
      console.log('✅ Sincronização em tempo real ativa');
      console.log('✅ Evolution API -> Supabase automático');
      
      console.log('\n📋 Próximos passos:');
      console.log('1. O monitor automático manterá a sincronização');
      console.log('2. Eventos serão processados em tempo real');
      console.log('3. Verifique os logs da Edge Function se necessário');
      
    } else {
      console.log('\n❌ CONFIGURAÇÃO FALHOU');
      console.log('💡 Verifique:');
      console.log('- Se a Edge Function foi deployada');
      console.log('- Se as credenciais estão corretas');
      console.log('- Se a instância está ativa na Evolution API');
    }
    
  } catch (error) {
    console.error('💥 Erro fatal na configuração:', error);
  }
  
  console.log('\n✅ Processo de configuração concluído!');
}

// Executar
main().catch(console.error);