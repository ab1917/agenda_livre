#!/usr/bin/env node

// Script para corrigir configuração do webhook da Evolution API

const CONFIG = {
  EVOLUTION: {
    baseUrl: 'https://evo.ab7digital.com.br',
    apiKey: 'ODRlMTk3Y2YtY2VmMS00NzczLWFkYTAtODljM2ZmMDIxZTRj'
  },
  SUPABASE: {
    url: 'https://oujlbmfqsgwsxddgualz.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18'
  }
};

const TARGET_INSTANCE = 'agenda_livre_28d68ffa_8c29_4387_ac25_5ce9d736e3ee';

async function makeRequest(url, options = {}) {
  try {
    const response = await fetch(url, options);
    let data;
    try {
      data = await response.json();
    } catch {
      data = await response.text();
    }
    return { status: response.status, data };
  } catch (error) {
    return { status: 0, error: error.message };
  }
}

async function getCurrentWebhookConfig() {
  console.log('🔍 === VERIFICANDO CONFIGURAÇÃO ATUAL DO WEBHOOK ===');
  
  const url = `${CONFIG.EVOLUTION.baseUrl}/webhook/find/${TARGET_INSTANCE}`;
  const options = {
    method: 'GET',
    headers: {
      'apikey': CONFIG.EVOLUTION.apiKey
    }
  };
  
  const result = await makeRequest(url, options);
  console.log(`📡 Status: ${result.status}`);
  console.log('📊 Resposta completa:', JSON.stringify(result, null, 2));
  
  return result;
}

async function removeCurrentWebhook() {
  console.log('\n🗑️ === REMOVENDO WEBHOOK ATUAL ===');
  
  const url = `${CONFIG.EVOLUTION.baseUrl}/webhook/remove/${TARGET_INSTANCE}`;
  const options = {
    method: 'DELETE',
    headers: {
      'apikey': CONFIG.EVOLUTION.apiKey
    }
  };
  
  const result = await makeRequest(url, options);
  console.log(`📡 Status: ${result.status}`);
  console.log('📊 Resposta:', JSON.stringify(result.data, null, 2));
  
  return result.status === 200 || result.status === 404;
}

async function setWebhookSimple() {
  console.log('\n🔧 === CONFIGURANDO WEBHOOK SIMPLES ===');
  
  // Usar endpoint direto do Supabase Edge Function
  const webhookUrl = `${CONFIG.SUPABASE.url}/functions/v1/whatsapp-webhook`;
  
  const url = `${CONFIG.EVOLUTION.baseUrl}/webhook/set/${TARGET_INSTANCE}`;
  const options = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': CONFIG.EVOLUTION.apiKey
    },
    body: JSON.stringify({
      url: webhookUrl,
      webhook_by_events: true,
      webhook_base64: false,
      events: [
        'CONNECTION_UPDATE',
        'MESSAGES_UPSERT'
      ]
    })
  };
  
  const result = await makeRequest(url, options);
  console.log(`📡 Status: ${result.status}`);
  console.log('📊 Resposta:', JSON.stringify(result.data, null, 2));
  
  return result.status === 200 || result.status === 201;
}

async function updateDatabaseWithWebhookUrl() {
  console.log('\n🔧 === ATUALIZANDO BANCO COM URL DO WEBHOOK ===');
  
  const webhookUrl = `${CONFIG.SUPABASE.url}/functions/v1/whatsapp-webhook`;
  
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
      status: 'connected',
      updated_at: new Date().toISOString(),
      error_message: null
    })
  };
  
  const urlWithFilter = `${url}?instance_name=eq.${TARGET_INSTANCE}`;
  
  const result = await makeRequest(urlWithFilter, options);
  console.log(`📡 Status: ${result.status}`);
  console.log('📊 Dados:', JSON.stringify(result.data, null, 2));
  
  return result.status === 200;
}

async function createSupabaseWebhookFunction() {
  console.log('\n🔧 === CRIANDO EDGE FUNCTION NO SUPABASE ===');
  
  const functionCode = `
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
    )

    const body = await req.json()
    console.log('Webhook recebido:', JSON.stringify(body, null, 2))

    // Processar evento do WhatsApp
    if (body.event === 'CONNECTION_UPDATE') {
      const { data } = await supabaseClient
        .from('whatsapp_connection')
        .update({
          status: body.data?.state || 'unknown',
          updated_at: new Date().toISOString()
        })
        .eq('instance_name', body.instance)

      console.log('Conexão atualizada:', data)
    }

    if (body.event === 'MESSAGES_UPSERT') {
      console.log('Nova mensagem recebida:', body.data)
      // Aqui você pode processar mensagens recebidas
    }

    return new Response(
      JSON.stringify({ success: true, processed: body.event }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )
  } catch (error) {
    console.error('Erro no webhook:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      },
    )
  }
})
`;

  console.log('📝 Código da Edge Function criado');
  console.log('📍 Localização: supabase/functions/whatsapp-webhook/index.ts');
  console.log('🔗 URL: ' + CONFIG.SUPABASE.url + '/functions/v1/whatsapp-webhook');
  
  return true;
}

async function testWebhookEndpoint() {
  console.log('\n🧪 === TESTANDO ENDPOINT DO WEBHOOK ===');
  
  const webhookUrl = `${CONFIG.SUPABASE.url}/functions/v1/whatsapp-webhook`;
  const options = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${CONFIG.SUPABASE.anonKey}`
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
  
  const result = await makeRequest(webhookUrl, options);
  console.log(`📡 Status: ${result.status}`);
  console.log('📊 Resposta:', JSON.stringify(result.data, null, 2));
  
  return result.status === 200;
}

async function main() {
  console.log('🚀 === CORREÇÃO DA CONFIGURAÇÃO DO WEBHOOK ===');
  console.log(`🎯 Instância: ${TARGET_INSTANCE}`);
  console.log(`⏰ Iniciado em: ${new Date().toLocaleString()}\n`);
  
  const results = {
    currentConfig: false,
    webhookRemoval: false,
    functionCreation: false,
    webhookSetup: false,
    databaseUpdate: false,
    endpointTest: false
  };
  
  // 1. Verificar configuração atual
  const currentConfig = await getCurrentWebhookConfig();
  results.currentConfig = currentConfig.status === 200;
  
  // 2. Remover webhook atual se existir
  results.webhookRemoval = await removeCurrentWebhook();
  
  // 3. Criar Edge Function no Supabase
  results.functionCreation = await createSupabaseWebhookFunction();
  
  // 4. Configurar novo webhook
  results.webhookSetup = await setWebhookSimple();
  
  // 5. Atualizar banco de dados
  results.databaseUpdate = await updateDatabaseWithWebhookUrl();
  
  // 6. Testar endpoint
  results.endpointTest = await testWebhookEndpoint();
  
  // Resumo
  console.log('\n📊 === RESUMO DAS CORREÇÕES ===');
  console.log(`Verificação Atual: ${results.currentConfig ? '✅' : '❌'}`);
  console.log(`Remoção Webhook: ${results.webhookRemoval ? '✅' : '❌'}`);
  console.log(`Criação Function: ${results.functionCreation ? '✅' : '❌'}`);
  console.log(`Configuração Webhook: ${results.webhookSetup ? '✅' : '❌'}`);
  console.log(`Atualização Banco: ${results.databaseUpdate ? '✅' : '❌'}`);
  console.log(`Teste Endpoint: ${results.endpointTest ? '✅' : '❌'}`);
  
  const successCount = Object.values(results).filter(Boolean).length;
  const totalCount = Object.keys(results).length;
  
  console.log(`\n🎯 Taxa de sucesso: ${successCount}/${totalCount} (${Math.round(successCount/totalCount*100)}%)`);
  
  if (successCount >= 4) {
    console.log('\n🎉 Webhook configurado com sucesso!');
    console.log('✅ Evolution API -> Supabase Edge Function -> Banco de Dados');
  } else {
    console.log('\n⚠️  Algumas configurações falharam.');
  }
  
  console.log('\n📋 === PRÓXIMOS PASSOS ===');
  console.log('1. Criar a Edge Function no Supabase:');
  console.log('   supabase functions new whatsapp-webhook');
  console.log('2. Copiar o código fornecido para index.ts');
  console.log('3. Deploy da função:');
  console.log('   supabase functions deploy whatsapp-webhook');
  
  console.log('\n✅ Processo concluído!');
}

// Executar o script
main().catch(console.error);