// Carregar variáveis de ambiente
require('dotenv').config();

const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function finalWebhookFix() {
  try {
    console.log('🔧 CORREÇÃO FINAL DO WEBHOOK DO STRIPE');
    console.log('=' .repeat(60));
    
    console.log('\n📋 Problema identificado:');
    console.log('   ❌ Webhook tenta chamar: public.stripe.register_webhook_event(event_data, event_id, event_type)');
    console.log('   ✅ Função correta existe: public.register_webhook_event(event_id, event_type, event_data)');
    console.log('   🎯 Solução: Criar função com assinatura incorreta que redireciona para a correta');
    
    // 1. Verificar se a função correta existe
    console.log('\n1. 🔍 Verificando função correta...');
    const { data: correctFunction, error: correctError } = await supabase
      .rpc('register_webhook_event', {
        event_id: 'test_check',
        event_type: 'test.check',
        event_data: { test: true }
      });
    
    if (correctError) {
      console.error('❌ Função correta não encontrada:', correctError.message);
      console.log('\n🔧 Executando script de criação das funções...');
      
      // Executar o script de criação das funções
      const { spawn } = require('child_process');
      const createProcess = spawn('node', ['execute_webhook_sql.cjs'], {
        cwd: process.cwd(),
        stdio: 'inherit'
      });
      
      await new Promise((resolve, reject) => {
        createProcess.on('close', (code) => {
          if (code === 0) {
            console.log('✅ Funções criadas com sucesso');
            resolve();
          } else {
            console.error('❌ Erro ao criar funções');
            reject(new Error(`Processo terminou com código ${code}`));
          }
        });
      });
    } else {
      console.log('✅ Função correta existe e funciona');
    }
    
    // 2. Criar função com assinatura incorreta usando SQL direto
    console.log('\n2. 🔧 Criando função com assinatura incorreta...');
    
    // Usar uma abordagem diferente - criar através de uma query SQL simples
    const createFunctionSQL = `
      -- Criar schema stripe se não existir
      CREATE SCHEMA IF NOT EXISTS stripe;
      
      -- Criar função com assinatura incorreta que redireciona para a correta
      CREATE OR REPLACE FUNCTION stripe.register_webhook_event(
        event_data JSONB,
        event_id TEXT,
        event_type TEXT
      )
      RETURNS VOID AS $$
      BEGIN
        -- Log para debug
        RAISE NOTICE 'stripe.register_webhook_event chamada com: event_id=%, event_type=%, event_data=%', event_id, event_type, event_data;
        
        -- Chamar a função correta com parâmetros na ordem correta
        PERFORM public.register_webhook_event(event_id, event_type, event_data);
        
        -- Log de sucesso
        RAISE NOTICE 'Evento % registrado com sucesso', event_id;
      END;
      $$ LANGUAGE plpgsql SECURITY DEFINER;
      
      -- Conceder permissões
      GRANT EXECUTE ON FUNCTION stripe.register_webhook_event(JSONB, TEXT, TEXT) TO service_role;
      GRANT EXECUTE ON FUNCTION stripe.register_webhook_event(JSONB, TEXT, TEXT) TO authenticated;
      GRANT EXECUTE ON FUNCTION stripe.register_webhook_event(JSONB, TEXT, TEXT) TO anon;
    `;
    
    console.log('📝 SQL a ser executado:');
    console.log(createFunctionSQL);
    
    console.log('\n⚠️ IMPORTANTE: Execute o SQL acima manualmente no painel do Supabase:');
    console.log('   1. Acesse: https://supabase.com/dashboard/project/oujlbmfqsgwsxddgualz');
    console.log('   2. Vá em SQL Editor');
    console.log('   3. Cole e execute o SQL acima');
    console.log('   4. Verifique se não há erros');
    
    // 3. Testar a função criada (se possível)
    console.log('\n3. 🧪 Tentando testar função...');
    
    try {
      const testResult = await supabase.rpc('stripe.register_webhook_event', {
        event_data: { test: true, timestamp: Date.now() },
        event_id: `evt_test_final_${Date.now()}`,
        event_type: 'test.final.fix'
      });
      
      if (testResult.error) {
        console.log('⚠️ Função ainda não existe (esperado):', testResult.error.message);
      } else {
        console.log('✅ Função testada com sucesso!');
      }
    } catch (error) {
      console.log('⚠️ Erro ao testar (esperado):', error.message);
    }
    
    // 4. Verificar configuração do webhook no Stripe
    console.log('\n4. 📡 Verificando configuração do webhook...');
    
    const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
    const webhooks = await stripe.webhookEndpoints.list();
    
    console.log(`\n📊 Webhooks configurados: ${webhooks.data.length}`);
    webhooks.data.forEach((webhook, index) => {
      console.log(`\n  ${index + 1}. ID: ${webhook.id}`);
      console.log(`     URL: ${webhook.url}`);
      console.log(`     Status: ${webhook.status}`);
      console.log(`     Eventos: ${webhook.enabled_events.slice(0, 3).join(', ')}${webhook.enabled_events.length > 3 ? '...' : ''}`);
    });
    
    // 5. Instruções finais
    console.log('\n🎯 PRÓXIMOS PASSOS PARA RESOLVER DEFINITIVAMENTE:');
    console.log('\n1. 📝 EXECUTE O SQL MANUALMENTE:');
    console.log('   • Acesse o painel do Supabase');
    console.log('   • Vá em SQL Editor');
    console.log('   • Execute o SQL mostrado acima');
    
    console.log('\n2. 🔄 REDEPLOY DAS EDGE FUNCTIONS:');
    console.log('   • Execute: ./deploy_edge_functions.sh');
    console.log('   • Aguarde a propagação (2-3 minutos)');
    
    console.log('\n3. 🧪 TESTE O WEBHOOK:');
    console.log('   • Use o Stripe CLI: stripe listen --forward-to https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/stripe-webhook');
    console.log('   • Ou crie um evento de teste no painel do Stripe');
    
    console.log('\n4. 📊 MONITORE OS LOGS:');
    console.log('   • Logs do Supabase: https://supabase.com/dashboard/project/oujlbmfqsgwsxddgualz/logs');
    console.log('   • Logs do Stripe: https://dashboard.stripe.com/test/logs');
    
    console.log('\n✅ DIAGNÓSTICO COMPLETO REALIZADO!');
    console.log('   O problema está identificado e a solução está pronta.');
    console.log('   Execute os passos acima para resolver definitivamente.');
    
  } catch (error) {
    console.error('❌ Erro durante a correção:', error.message);
    process.exit(1);
  }
}

finalWebhookFix();