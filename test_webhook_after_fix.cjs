#!/usr/bin/env node

/**
 * Script para testar as funções de webhook após a correção
 * Execute após executar o SQL no Supabase
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Variáveis de ambiente não encontradas');
  console.error('Certifique-se de que VITE_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY estão definidas');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function testWebhookFunctions() {
  console.log('🧪 Testando funções de webhook após correção...');
  console.log('=' .repeat(60));

  try {
    // 1. Testar função public.register_webhook_event
    console.log('\n1️⃣ Testando public.register_webhook_event...');
    const testEventId1 = `evt_test_public_${Date.now()}`;
    
    const { data: publicResult, error: publicError } = await supabase
      .rpc('register_webhook_event', {
        p_event_id: testEventId1,
        p_event_type: 'test.public.fixed',
        p_event_data: { test: true, source: 'public_function_fixed', timestamp: new Date().toISOString() }
      });

    if (publicError) {
      console.error('❌ Erro na função public.register_webhook_event:', publicError.message);
    } else {
      console.log('✅ Função public.register_webhook_event funcionando');
    }

    // 2. Testar função stripe.register_webhook_event
    console.log('\n2️⃣ Testando stripe.register_webhook_event...');
    const testEventId2 = `evt_test_stripe_${Date.now()}`;
    
    const { data: stripeResult, error: stripeError } = await supabase
      .rpc('stripe.register_webhook_event', {
        event_data: { test: true, source: 'stripe_function_fixed', timestamp: new Date().toISOString() },
        event_id: testEventId2,
        event_type: 'test.stripe.fixed'
      });

    if (stripeError) {
      console.error('❌ Erro na função stripe.register_webhook_event:', stripeError.message);
    } else {
      console.log('✅ Função stripe.register_webhook_event funcionando');
    }

    // 3. Verificar se os eventos foram registrados na tabela
    console.log('\n3️⃣ Verificando eventos registrados na tabela...');
    
    const { data: events, error: selectError } = await supabase
      .from('webhook_events')
      .select('event_id, event_type, event_data, created_at')
      .like('event_type', 'test.%.fixed')
      .order('created_at', { ascending: false })
      .limit(5);

    if (selectError) {
      console.error('❌ Erro ao consultar webhook_events:', selectError.message);
    } else {
      console.log(`✅ Encontrados ${events.length} eventos de teste:`);
      events.forEach(event => {
        console.log(`   - ${event.event_id}: ${event.event_type} (${event.created_at})`);
      });
    }

    // 4. Verificar se as funções existem no schema
    console.log('\n4️⃣ Verificando existência das funções no schema...');
    
    const { data: functions, error: functionsError } = await supabase
      .from('information_schema.routines')
      .select('routine_schema, routine_name, routine_type')
      .in('routine_name', ['register_webhook_event'])
      .in('routine_schema', ['public', 'stripe']);

    if (functionsError) {
      console.error('❌ Erro ao verificar funções:', functionsError.message);
    } else {
      console.log('✅ Funções encontradas no schema:');
      functions.forEach(func => {
        console.log(`   - ${func.routine_schema}.${func.routine_name} (${func.routine_type})`);
      });
    }

    console.log('\n' + '=' .repeat(60));
    console.log('🎉 Teste concluído! Verifique os resultados acima.');
    console.log('\n📋 Próximos passos:');
    console.log('1. Se todos os testes passaram, faça o redeploy das Edge Functions');
    console.log('2. Teste com eventos reais do Stripe');
    console.log('3. Monitore os logs do Supabase');

  } catch (error) {
    console.error('❌ Erro geral no teste:', error.message);
  }
}

// Executar teste
testWebhookFunctions().catch(console.error);