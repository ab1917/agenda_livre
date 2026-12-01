#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Variáveis de ambiente SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórias');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function testWebhookFunctions() {
  console.log('🧪 Testando funções de webhook do Stripe...');
  
  const testEvent = {
    id: 'evt_test_' + Date.now(),
    type: 'test.event',
    data: { test: true }
  };

  console.log('\n1. 🔍 Verificando se as funções existem...');
  
  // Verificar funções existentes
  const { data: functions, error: funcError } = await supabase
    .from('information_schema.routines')
    .select('routine_name, routine_schema, routine_type')
    .eq('routine_name', 'register_webhook_event');
  
  if (funcError) {
    console.error('❌ Erro ao verificar funções:', funcError.message);
  } else {
    console.log('✅ Funções encontradas:');
    functions.forEach(func => {
      console.log(`   - ${func.routine_schema}.${func.routine_name} (${func.routine_type})`);
    });
  }

  console.log('\n2. 🧪 Testando função public.register_webhook_event...');
  
  try {
    const { data, error } = await supabase.rpc('register_webhook_event', {
      event_id: testEvent.id + '_public',
      event_type: testEvent.type,
      event_data: testEvent.data
    });
    
    if (error) {
      console.error('❌ Erro ao chamar public.register_webhook_event:', error.message);
    } else {
      console.log('✅ public.register_webhook_event funcionando');
    }
  } catch (err) {
    console.error('❌ Exceção ao chamar public.register_webhook_event:', err.message);
  }

  console.log('\n3. 🧪 Testando função stripe.register_webhook_event...');
  
  try {
    // Tentar chamar a função stripe.register_webhook_event diretamente
    const { data, error } = await supabase
      .rpc('stripe.register_webhook_event', {
        event_data: testEvent.data,
        event_id: testEvent.id + '_stripe',
        event_type: testEvent.type
      });
    
    if (error) {
      console.error('❌ Erro ao chamar stripe.register_webhook_event:', error.message);
    } else {
      console.log('✅ stripe.register_webhook_event funcionando');
    }
  } catch (err) {
    console.error('❌ Exceção ao chamar stripe.register_webhook_event:', err.message);
  }

  console.log('\n4. 🔍 Verificando tabela webhook_events...');
  
  try {
    const { data: events, error: eventsError } = await supabase
      .from('webhook_events')
      .select('*')
      .limit(5)
      .order('created_at', { ascending: false });
    
    if (eventsError) {
      console.error('❌ Erro ao verificar webhook_events:', eventsError.message);
      
      // Verificar se a tabela existe
      const { data: tables, error: tableError } = await supabase
        .from('information_schema.tables')
        .select('table_name, table_schema')
        .eq('table_name', 'webhook_events');
      
      if (tableError) {
        console.error('❌ Erro ao verificar existência da tabela:', tableError.message);
      } else if (tables.length === 0) {
        console.log('⚠️  Tabela webhook_events não existe');
      } else {
        console.log('✅ Tabela webhook_events existe:', tables);
      }
    } else {
      console.log('✅ Tabela webhook_events acessível');
      console.log(`   Eventos encontrados: ${events.length}`);
      if (events.length > 0) {
        console.log('   Últimos eventos:');
        events.forEach(event => {
          console.log(`   - ${event.event_id}: ${event.event_type} (${event.created_at})`);
        });
      }
    }
  } catch (err) {
    console.error('❌ Exceção ao verificar webhook_events:', err.message);
  }

  console.log('\n📋 Resumo do teste:');
  console.log('   - As funções register_webhook_event foram testadas');
  console.log('   - A tabela webhook_events foi verificada');
  console.log('   - Se houver erros acima, eles precisam ser corrigidos');
  
  console.log('\n✅ Teste concluído!');
}

testWebhookFunctions().catch(console.error);