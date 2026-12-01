const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function testWebhookFunction() {
  console.log('🧪 Testando função register_webhook_event com parâmetros corretos...');
  
  // Dados de teste simulando um evento real do Stripe
  const testEvent = {
    id: 'evt_test_webhook_fix_' + Date.now(),
    type: 'invoice.payment_succeeded',
    data: {
      object: {
        id: 'in_test_123',
        amount_paid: 2490,
        currency: 'brl',
        status: 'paid'
      }
    }
  };

  try {
    // Testar com os parâmetros CORRETOS
    console.log('📝 Testando com parâmetros corretos (p_event_id, p_event_type, p_event_data)...');
    
    const { data, error } = await supabase.rpc('register_webhook_event', {
      p_event_id: testEvent.id,
      p_event_type: testEvent.type,
      p_event_data: testEvent.data
    });

    if (error) {
      console.error('❌ Erro:', error.message);
      return false;
    }

    console.log('✅ Sucesso! Função executada corretamente');
    console.log('📊 Resultado:', data);

    // Verificar se o evento foi registrado
    const { data: events, error: selectError } = await supabase
      .from('webhook_events')
      .select('*')
      .eq('event_id', testEvent.id)
      .single();

    if (selectError) {
      console.error('❌ Erro ao buscar evento:', selectError.message);
      return false;
    }

    console.log('✅ Evento registrado com sucesso na tabela webhook_events:');
    console.log('📋 Dados do evento:', {
      event_id: events.event_id,
      event_type: events.event_type,
      created_at: events.created_at
    });

    return true;

  } catch (error) {
    console.error('❌ Erro inesperado:', error.message);
    return false;
  }
}

async function testIncorrectParameters() {
  console.log('\n🧪 Testando com parâmetros INCORRETOS (para confirmar o erro anterior)...');
  
  const testEvent = {
    id: 'evt_test_wrong_params_' + Date.now(),
    type: 'test.incorrect_params',
    data: { test: true }
  };

  try {
    // Testar com os parâmetros INCORRETOS (como estava antes)
    const { data, error } = await supabase.rpc('register_webhook_event', {
      event_id: testEvent.id,  // INCORRETO - deveria ser p_event_id
      event_type: testEvent.type,  // INCORRETO - deveria ser p_event_type
      event_data: testEvent.data   // INCORRETO - deveria ser p_event_data
    });

    if (error) {
      console.log('✅ Confirmado! Erro esperado com parâmetros incorretos:', error.message);
      return true;
    }

    console.log('⚠️ Inesperado: função executou com parâmetros incorretos');
    return false;

  } catch (error) {
    console.log('✅ Confirmado! Erro esperado:', error.message);
    return true;
  }
}

async function main() {
  console.log('🚀 Iniciando teste da correção do webhook...');
  console.log('📍 Projeto:', process.env.SUPABASE_URL);
  
  // Teste 1: Parâmetros corretos
  const correctTest = await testWebhookFunction();
  
  // Teste 2: Parâmetros incorretos (para confirmar o problema anterior)
  const incorrectTest = await testIncorrectParameters();
  
  console.log('\n📊 RESUMO DOS TESTES:');
  console.log('✅ Parâmetros corretos:', correctTest ? 'PASSOU' : 'FALHOU');
  console.log('✅ Parâmetros incorretos (erro esperado):', incorrectTest ? 'PASSOU' : 'FALHOU');
  
  if (correctTest && incorrectTest) {
    console.log('\n🎉 CORREÇÃO CONFIRMADA!');
    console.log('📝 A função register_webhook_event agora funciona corretamente');
    console.log('🔧 Próximo passo: Deploy da Edge Function corrigida');
  } else {
    console.log('\n❌ Ainda há problemas a resolver');
  }
}

main().catch(console.error);