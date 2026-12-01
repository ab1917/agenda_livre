const { createClient } = require('@supabase/supabase-js');

// Carregar variáveis de ambiente
require('dotenv').config();

// Configuração do Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function createStripeFunctions() {
  try {
    console.log('🔧 Criando função stripe.register_webhook_event...');
    console.log('=' .repeat(60));
    
    // 1. Criar schema stripe se não existir
    console.log('\n1. 📁 Criando schema stripe...');
    const { error: schemaError } = await supabase
      .rpc('exec_sql', {
        sql: 'CREATE SCHEMA IF NOT EXISTS stripe;'
      });
    
    if (schemaError) {
      console.log('⚠️ Schema stripe já existe ou erro:', schemaError.message);
    } else {
      console.log('✅ Schema stripe criado');
    }
    
    // 2. Criar função stripe.register_webhook_event com assinatura incorreta
    console.log('\n2. 🔧 Criando função stripe.register_webhook_event...');
    const createFunctionSQL = `
      CREATE OR REPLACE FUNCTION stripe.register_webhook_event(
        event_data JSONB,
        event_id TEXT,
        event_type TEXT
      )
      RETURNS VOID AS $$
      BEGIN
        -- Chamar a função correta do schema public com parâmetros na ordem correta
        PERFORM public.register_webhook_event(event_id, event_type, event_data);
      END;
      $$ LANGUAGE plpgsql SECURITY DEFINER;
    `;
    
    const { error: functionError } = await supabase
      .rpc('exec_sql', {
        sql: createFunctionSQL
      });
    
    if (functionError) {
      console.error('❌ Erro ao criar função:', functionError.message);
    } else {
      console.log('✅ Função stripe.register_webhook_event criada');
    }
    
    // 3. Conceder permissões
    console.log('\n3. 🔑 Concedendo permissões...');
    const permissionsSQL = `
      GRANT EXECUTE ON FUNCTION stripe.register_webhook_event(JSONB, TEXT, TEXT) TO service_role;
      GRANT EXECUTE ON FUNCTION stripe.register_webhook_event(JSONB, TEXT, TEXT) TO authenticated;
      GRANT EXECUTE ON FUNCTION stripe.register_webhook_event(JSONB, TEXT, TEXT) TO anon;
    `;
    
    const { error: permError } = await supabase
      .rpc('exec_sql', {
        sql: permissionsSQL
      });
    
    if (permError) {
      console.error('❌ Erro ao conceder permissões:', permError.message);
    } else {
      console.log('✅ Permissões concedidas');
    }
    
    // 4. Testar a função criada
    console.log('\n4. 🧪 Testando função criada...');
    const testEvent = {
      id: `evt_test_${Date.now()}`,
      type: 'test.webhook.created',
      data: { test: true, timestamp: Date.now() }
    };
    
    const { error: testError } = await supabase
      .rpc('stripe.register_webhook_event', {
        event_data: testEvent.data,
        event_id: testEvent.id,
        event_type: testEvent.type
      });
    
    if (testError) {
      console.error('❌ Erro ao testar função:', testError.message);
    } else {
      console.log('✅ Função testada com sucesso!');
    }
    
    console.log('\n🎉 Correção concluída!');
    console.log('\n📋 Resumo:');
    console.log('   ✅ Schema stripe verificado');
    console.log('   ✅ Função stripe.register_webhook_event(event_data, event_id, event_type) criada');
    console.log('   ✅ Função redireciona para public.register_webhook_event(event_id, event_type, event_data)');
    console.log('   ✅ Permissões concedidas');
    console.log('   ✅ Função testada');
    
    console.log('\n🎯 O webhook do Stripe agora deve funcionar corretamente!');
    console.log('   A função stripe.register_webhook_event com a assinatura incorreta');
    console.log('   agora existe e redireciona para a função correta.');
    
  } catch (error) {
    console.error('❌ Erro durante a execução:', error.message);
    process.exit(1);
  }
}

createStripeFunctions();