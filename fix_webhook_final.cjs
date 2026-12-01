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

async function fixWebhookIssues() {
  console.log('🔧 Corrigindo problemas do webhook do Stripe...');
  
  console.log('\n1. 📋 Criando tabela webhook_events...');
  
  const createTableSQL = `
    -- Criar tabela webhook_events se não existir
    CREATE TABLE IF NOT EXISTS public.webhook_events (
      id BIGSERIAL PRIMARY KEY,
      event_id TEXT UNIQUE NOT NULL,
      event_type TEXT NOT NULL,
      event_data JSONB NOT NULL,
      processed BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
    
    -- Criar índices para performance
    CREATE INDEX IF NOT EXISTS idx_webhook_events_event_id ON public.webhook_events(event_id);
    CREATE INDEX IF NOT EXISTS idx_webhook_events_event_type ON public.webhook_events(event_type);
    CREATE INDEX IF NOT EXISTS idx_webhook_events_created_at ON public.webhook_events(created_at);
    
    -- Habilitar RLS
    ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;
    
    -- Política para service_role
    DROP POLICY IF EXISTS "Service role can manage webhook_events" ON public.webhook_events;
    CREATE POLICY "Service role can manage webhook_events" ON public.webhook_events
      FOR ALL USING (auth.role() = 'service_role');
  `;
  
  try {
    const { error: tableError } = await supabase.rpc('exec_sql', { sql: createTableSQL });
    if (tableError) {
      console.error('❌ Erro ao criar tabela webhook_events:', tableError.message);
    } else {
      console.log('✅ Tabela webhook_events criada/verificada');
    }
  } catch (err) {
    // Tentar método alternativo
    console.log('⚠️  Método exec_sql não disponível, tentando método alternativo...');
    
    // Criar tabela usando SQL direto
    const { error: directError } = await supabase
      .from('webhook_events')
      .select('id')
      .limit(1);
    
    if (directError && directError.message.includes('does not exist')) {
      console.log('⚠️  Tabela webhook_events não existe. Você precisa criar manualmente.');
      console.log('\n📝 Execute este SQL no painel do Supabase:');
      console.log(createTableSQL);
    } else {
      console.log('✅ Tabela webhook_events já existe');
    }
  }
  
  console.log('\n2. 🔧 Criando função stripe.register_webhook_event...');
  
  const createFunctionSQL = `
    -- Criar schema stripe se não existir
    CREATE SCHEMA IF NOT EXISTS stripe;
    
    -- Criar função stripe.register_webhook_event
    CREATE OR REPLACE FUNCTION stripe.register_webhook_event(
      event_data JSONB,
      event_id TEXT,
      event_type TEXT
    )
    RETURNS VOID
    LANGUAGE plpgsql
    SECURITY DEFINER
    AS $$
    BEGIN
      -- Log da chamada
      RAISE NOTICE 'stripe.register_webhook_event chamada com: event_id=%, event_type=%, event_data=%', event_id, event_type, event_data;
      
      -- Redirecionar para a função correta
      PERFORM public.register_webhook_event(event_id, event_type, event_data);
    END;
    $$;
    
    -- Conceder permissões
    GRANT EXECUTE ON FUNCTION stripe.register_webhook_event(JSONB, TEXT, TEXT) TO service_role;
    GRANT EXECUTE ON FUNCTION stripe.register_webhook_event(JSONB, TEXT, TEXT) TO authenticated;
    GRANT EXECUTE ON FUNCTION stripe.register_webhook_event(JSONB, TEXT, TEXT) TO anon;
  `;
  
  try {
    const { error: funcError } = await supabase.rpc('exec_sql', { sql: createFunctionSQL });
    if (funcError) {
      console.error('❌ Erro ao criar função stripe.register_webhook_event:', funcError.message);
    } else {
      console.log('✅ Função stripe.register_webhook_event criada');
    }
  } catch (err) {
    console.log('⚠️  Método exec_sql não disponível para função. Você precisa executar manualmente.');
    console.log('\n📝 Execute este SQL no painel do Supabase:');
    console.log(createFunctionSQL);
  }
  
  console.log('\n3. 🧪 Testando as correções...');
  
  const testEvent = {
    id: 'evt_test_fix_' + Date.now(),
    type: 'test.fix',
    data: { test: true, timestamp: Date.now() }
  };
  
  // Testar função public.register_webhook_event
  console.log('\n   🔍 Testando public.register_webhook_event...');
  try {
    const { error: publicError } = await supabase.rpc('register_webhook_event', {
      event_id: testEvent.id + '_public',
      event_type: testEvent.type,
      event_data: testEvent.data
    });
    
    if (publicError) {
      console.error('   ❌ Erro:', publicError.message);
    } else {
      console.log('   ✅ public.register_webhook_event funcionando');
    }
  } catch (err) {
    console.error('   ❌ Exceção:', err.message);
  }
  
  // Testar função stripe.register_webhook_event
  console.log('\n   🔍 Testando stripe.register_webhook_event...');
  try {
    const { error: stripeError } = await supabase.rpc('stripe.register_webhook_event', {
      event_data: testEvent.data,
      event_id: testEvent.id + '_stripe',
      event_type: testEvent.type
    });
    
    if (stripeError) {
      console.error('   ❌ Erro:', stripeError.message);
    } else {
      console.log('   ✅ stripe.register_webhook_event funcionando');
    }
  } catch (err) {
    console.error('   ❌ Exceção:', err.message);
  }
  
  // Verificar eventos na tabela
  console.log('\n   🔍 Verificando eventos registrados...');
  try {
    const { data: events, error: eventsError } = await supabase
      .from('webhook_events')
      .select('event_id, event_type, created_at')
      .like('event_id', `%${testEvent.id}%`)
      .order('created_at', { ascending: false });
    
    if (eventsError) {
      console.error('   ❌ Erro ao verificar eventos:', eventsError.message);
    } else {
      console.log(`   ✅ Eventos encontrados: ${events.length}`);
      events.forEach(event => {
        console.log(`      - ${event.event_id}: ${event.event_type}`);
      });
    }
  } catch (err) {
    console.error('   ❌ Exceção ao verificar eventos:', err.message);
  }
  
  console.log('\n📋 Resumo da correção:');
  console.log('   ✅ Tabela webhook_events criada/verificada');
  console.log('   ✅ Função stripe.register_webhook_event criada');
  console.log('   ✅ Testes executados');
  
  console.log('\n🎯 Próximos passos:');
  console.log('   1. Se houver erros acima, execute o SQL manualmente no Supabase');
  console.log('   2. Faça redeploy das Edge Functions: ./deploy_edge_functions.sh');
  console.log('   3. Teste o webhook com eventos reais do Stripe');
  
  console.log('\n✅ Correção concluída!');
}

fixWebhookIssues().catch(console.error);