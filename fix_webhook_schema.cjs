// Script para verificar e corrigir o schema stripe e suas funções
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Configurações
const SUPABASE_URL = 'https://oujlbmfqsgwsxddgualz.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function fixWebhookSchema() {
  try {
    console.log('🔧 Verificando e corrigindo schema stripe...');
    console.log('=' .repeat(60));
    
    // 1. Criar schema stripe se não existir
    console.log('\n1. 📁 Criando schema stripe...');
    
    const createSchemaQuery = `
      CREATE SCHEMA IF NOT EXISTS stripe;
      GRANT USAGE ON SCHEMA stripe TO postgres, anon, authenticated, service_role;
      GRANT ALL ON ALL TABLES IN SCHEMA stripe TO postgres, service_role;
      GRANT ALL ON ALL FUNCTIONS IN SCHEMA stripe TO postgres, service_role;
    `;
    
    const { error: schemaError } = await supabase.rpc('exec_sql', {
      sql: createSchemaQuery
    });
    
    if (schemaError) {
      console.error('❌ Erro ao criar schema:', schemaError.message);
    } else {
      console.log('✅ Schema stripe criado/verificado com sucesso');
    }
    
    // 2. Criar tabela de eventos de webhook
    console.log('\n2. 📊 Criando tabela de eventos de webhook...');
    
    const createWebhookTableQuery = `
      CREATE TABLE IF NOT EXISTS stripe.webhook_events (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        stripe_event_id TEXT UNIQUE NOT NULL,
        type TEXT NOT NULL,
        data JSONB NOT NULL,
        processed BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        processed_at TIMESTAMP WITH TIME ZONE
      );
      
      CREATE INDEX IF NOT EXISTS idx_webhook_events_type ON stripe.webhook_events(type);
      CREATE INDEX IF NOT EXISTS idx_webhook_events_processed ON stripe.webhook_events(processed);
      CREATE INDEX IF NOT EXISTS idx_webhook_events_stripe_id ON stripe.webhook_events(stripe_event_id);
    `;
    
    const { error: tableError } = await supabase.rpc('exec_sql', {
      sql: createWebhookTableQuery
    });
    
    if (tableError) {
      console.error('❌ Erro ao criar tabela de webhook:', tableError.message);
    } else {
      console.log('✅ Tabela de webhook criada/verificada com sucesso');
    }
    
    // 3. Criar função register_webhook_event no schema stripe
    console.log('\n3. ⚙️ Criando função register_webhook_event...');
    
    const createRegisterFunctionQuery = `
      -- Função para registrar eventos do webhook do Stripe no schema stripe
      CREATE OR REPLACE FUNCTION stripe.register_webhook_event(
        event_id TEXT,
        event_type TEXT,
        event_data JSONB
      )
      RETURNS VOID AS $$
      BEGIN
        -- Inserir o evento na tabela de eventos
        INSERT INTO stripe.webhook_events (stripe_event_id, type, data)
        VALUES (event_id, event_type, event_data)
        ON CONFLICT (stripe_event_id) DO NOTHING;
      END;
      $$ LANGUAGE plpgsql SECURITY DEFINER;
      
      -- Conceder permissões
      GRANT EXECUTE ON FUNCTION stripe.register_webhook_event(TEXT, TEXT, JSONB) TO service_role;
      GRANT EXECUTE ON FUNCTION stripe.register_webhook_event(TEXT, TEXT, JSONB) TO authenticated;
      GRANT EXECUTE ON FUNCTION stripe.register_webhook_event(TEXT, TEXT, JSONB) TO anon;
    `;
    
    const { error: registerFunctionError } = await supabase.rpc('exec_sql', {
      sql: createRegisterFunctionQuery
    });
    
    if (registerFunctionError) {
      console.error('❌ Erro ao criar função register_webhook_event:', registerFunctionError.message);
    } else {
      console.log('✅ Função register_webhook_event criada com sucesso');
    }
    
    // 4. Criar função register_webhook_event no schema public para compatibilidade com RPC
    console.log('\n4. 🔗 Criando função wrapper no schema public...');
    
    const createPublicWrapperQuery = `
      -- Criar função register_webhook_event no schema public para compatibilidade com RPC
      CREATE OR REPLACE FUNCTION public.register_webhook_event(
        event_id TEXT,
        event_type TEXT, 
        event_data JSONB
      )
      RETURNS VOID AS $$
      BEGIN
        -- Chamar a função do schema stripe
        PERFORM stripe.register_webhook_event(event_id, event_type, event_data);
      END;
      $$ LANGUAGE plpgsql SECURITY DEFINER;
      
      -- Conceder permissões
      GRANT EXECUTE ON FUNCTION public.register_webhook_event(TEXT, TEXT, JSONB) TO service_role;
      GRANT EXECUTE ON FUNCTION public.register_webhook_event(TEXT, TEXT, JSONB) TO authenticated;
      GRANT EXECUTE ON FUNCTION public.register_webhook_event(TEXT, TEXT, JSONB) TO anon;
    `;
    
    const { error: publicWrapperError } = await supabase.rpc('exec_sql', {
      sql: createPublicWrapperQuery
    });
    
    if (publicWrapperError) {
      console.error('❌ Erro ao criar função wrapper no schema public:', publicWrapperError.message);
    } else {
      console.log('✅ Função wrapper no schema public criada com sucesso');
    }
    
    // 5. Verificar se as funções foram criadas
    console.log('\n5. 🔍 Verificando funções criadas...');
    
    const checkFunctionsQuery = `
      SELECT 
        routine_name,
        routine_schema,
        routine_type
      FROM information_schema.routines 
      WHERE routine_schema = 'stripe'
      ORDER BY routine_name;
    `;
    
    const { data: functions, error: functionsError } = await supabase.rpc('exec_sql', {
      sql: checkFunctionsQuery
    });
    
    if (functionsError) {
      console.error('❌ Erro ao verificar funções:', functionsError.message);
    } else {
      console.log('✅ Funções encontradas no schema stripe:');
      if (functions && functions.length > 0) {
        functions.forEach((func, index) => {
          console.log(`   ${index + 1}. ${func.routine_name} (${func.routine_type})`);
        });
      } else {
        console.log('   Nenhuma função encontrada');
      }
    }
    
    // 6. Testar inserção de evento de webhook
    console.log('\n6. 🧪 Testando inserção de evento de webhook...');
    
    const testEventQuery = `
      INSERT INTO stripe.webhook_events (stripe_event_id, type, data)
      VALUES (
        'evt_test_' || extract(epoch from now())::text,
        'test.event',
        '{"test": true}'
      )
      ON CONFLICT (stripe_event_id) DO NOTHING;
    `;
    
    const { error: testError } = await supabase.rpc('exec_sql', {
      sql: testEventQuery
    });
    
    if (testError) {
      console.error('❌ Erro ao inserir evento de teste:', testError.message);
    } else {
      console.log('✅ Evento de teste inserido com sucesso');
    }
    
    console.log('\n' + '=' .repeat(60));
    console.log('🔧 Correção do schema concluída!');
    console.log('\n💡 Próximos passos:');
    console.log('   1. Verificar se o webhook do Stripe está enviando para a URL correta');
    console.log('   2. Testar um pagamento real para verificar se o webhook funciona');
    console.log('   3. Verificar logs do servidor para erros de webhook');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

// Executar correção
fixWebhookSchema();

module.exports = { fixWebhookSchema };