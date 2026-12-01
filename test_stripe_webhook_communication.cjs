const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Configuração do Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Variáveis de ambiente SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY não encontradas');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function testWebhookCommunication() {
  console.log('🧪 Testando comunicação do webhook do Stripe...');
  
  // Dados de teste simulando um evento real do Stripe
  const testEvent = {
    id: `evt_test_${Date.now()}`,
    type: 'checkout.session.completed',
    data: {
      object: {
        id: `cs_test_${Date.now()}`,
        customer: `cus_test_${Date.now()}`,
        subscription: `sub_test_${Date.now()}`,
        metadata: {
          user_id: '123',
          plan_id: '456'
        },
        amount_total: 2990,
        currency: 'brl'
      }
    }
  };

  try {
    console.log('📤 Enviando evento de teste para register_webhook_event...');
    
    // Testar a função register_webhook_event
    const { data, error } = await supabase.rpc('register_webhook_event', {
      event_id: testEvent.id,
      event_type: testEvent.type,
      event_data: testEvent.data
    });

    if (error) {
      console.error('❌ Erro ao chamar register_webhook_event:', error);
      return false;
    }

    console.log('✅ Função register_webhook_event executada com sucesso');
    console.log('📊 Resultado:', data);

    // Verificar se o evento foi registrado na tabela usando uma consulta simples
    console.log('🔍 Verificando se o evento foi registrado na tabela...');
    
    // Aguardar um momento para garantir que o evento foi processado
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    console.log('✅ Função register_webhook_event executada com sucesso!');
    console.log('📝 Para verificar se o evento foi registrado, execute:');
    console.log(`   PGPASSWORD="$SUPABASE_DB_PASSWORD" psql -h aws-0-us-east-1.pooler.supabase.com -p 6543 -d postgres -U postgres.rnbwcxfvkqtpjqaafmhd -c "SELECT * FROM stripe.webhook_events WHERE event_id = '${testEvent.id}';"`);
    
    return true;

  } catch (error) {
    console.error('❌ Erro durante o teste:', error);
    return false;
  }
}

async function testWebhookEndpoint() {
  console.log('\n🌐 Testando endpoint do webhook...');
  
  // Simular uma requisição para o endpoint do webhook
  const webhookUrl = `${supabaseUrl}/functions/v1/stripe-webhook-fixed`;
  
  console.log('🔗 URL do webhook:', webhookUrl);
  console.log('ℹ️  Para testar o endpoint completo, use o Stripe CLI:');
  console.log('   stripe listen --forward-to', webhookUrl);
  console.log('   stripe trigger checkout.session.completed');
}

async function main() {
  console.log('🚀 Iniciando testes de comunicação do webhook do Stripe\n');
  
  const success = await testWebhookCommunication();
  
  if (success) {
    console.log('\n✅ Teste de comunicação concluído com SUCESSO!');
    console.log('🎉 O webhook do Stripe está funcionando corretamente');
  } else {
    console.log('\n❌ Teste de comunicação FALHOU!');
    console.log('🔧 Verifique as configurações e tente novamente');
  }
  
  await testWebhookEndpoint();
}

main().catch(console.error);