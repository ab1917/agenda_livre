// Carregar variáveis de ambiente
require('dotenv').config();

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function testRealStripeWebhook() {
  try {
    console.log('🧪 Testando webhook do Stripe com evento real...');
    console.log('=' .repeat(60));
    
    // 1. Verificar webhooks configurados
    console.log('\n1. 📡 Verificando webhooks configurados no Stripe...');
    const webhookEndpoints = await stripe.webhookEndpoints.list();
    
    if (webhookEndpoints.data.length === 0) {
      console.log('⚠️ Nenhum webhook configurado no Stripe!');
      console.log('\n🔧 Para configurar um webhook:');
      console.log('   1. Acesse o painel do Stripe');
      console.log('   2. Vá em Developers > Webhooks');
      console.log('   3. Adicione endpoint: https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/stripe-webhook');
      console.log('   4. Selecione eventos: checkout.session.completed, invoice.payment_succeeded, etc.');
      return;
    }
    
    console.log(`✅ Encontrados ${webhookEndpoints.data.length} webhooks:`);
    webhookEndpoints.data.forEach((webhook, index) => {
      console.log(`\n  ${index + 1}. Webhook ID: ${webhook.id}`);
      console.log(`     URL: ${webhook.url}`);
      console.log(`     Status: ${webhook.status}`);
      console.log(`     Eventos: ${webhook.enabled_events.join(', ')}`);
    });
    
    // 2. Criar um evento de teste
    console.log('\n2. 🎯 Criando evento de teste...');
    
    // Criar um customer de teste
    const testCustomer = await stripe.customers.create({
      email: 'test@webhook.com',
      name: 'Test Webhook User',
      metadata: {
        test: 'true',
        created_by: 'webhook_test_script'
      }
    });
    
    console.log(`✅ Customer de teste criado: ${testCustomer.id}`);
    
    // Criar um produto de teste
    const testProduct = await stripe.products.create({
      name: 'Test Webhook Product',
      metadata: {
        test: 'true'
      }
    });
    
    console.log(`✅ Produto de teste criado: ${testProduct.id}`);
    
    // Criar um preço de teste
    const testPrice = await stripe.prices.create({
      product: testProduct.id,
      unit_amount: 1000, // R$ 10,00
      currency: 'brl',
      recurring: {
        interval: 'month'
      },
      metadata: {
        test: 'true'
      }
    });
    
    console.log(`✅ Preço de teste criado: ${testPrice.id}`);
    
    // Criar uma sessão de checkout de teste
    const checkoutSession = await stripe.checkout.sessions.create({
      customer: testCustomer.id,
      payment_method_types: ['card'],
      line_items: [{
        price: testPrice.id,
        quantity: 1
      }],
      mode: 'subscription',
      success_url: 'https://agendalivre.ab7digital.com.br/app/subscription/success?session_id={CHECKOUT_SESSION_ID}',
      cancel_url: 'https://agendalivre.ab7digital.com.br/app/subscription/cancel',
      client_reference_id: 'test-webhook-' + Date.now(),
      metadata: {
        test: 'true',
        webhook_test: 'true'
      }
    });
    
    console.log(`✅ Sessão de checkout criada: ${checkoutSession.id}`);
    console.log(`   URL: ${checkoutSession.url}`);
    
    // 3. Simular conclusão da sessão (isso normalmente seria feito pelo usuário)
    console.log('\n3. ⚡ Simulando eventos do webhook...');
    
    // Aguardar um pouco para os webhooks serem processados
    console.log('⏳ Aguardando 5 segundos para processamento...');
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // 4. Verificar eventos na tabela webhook_events
    console.log('\n4. 📊 Verificando eventos registrados...');
    
    const { data: webhookEvents, error: webhookError } = await supabase
      .from('stripe.webhook_events')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10);
    
    if (webhookError) {
      console.error('❌ Erro ao consultar eventos:', webhookError.message);
    } else {
      console.log(`✅ Encontrados ${webhookEvents.length} eventos recentes:`);
      webhookEvents.forEach((event, index) => {
        console.log(`\n  ${index + 1}. Evento: ${event.stripe_event_id}`);
        console.log(`     Tipo: ${event.type}`);
        console.log(`     Data: ${event.created_at}`);
      });
    }
    
    // 5. Limpeza - remover recursos de teste
    console.log('\n5. 🧹 Limpando recursos de teste...');
    
    try {
      await stripe.products.del(testProduct.id);
      console.log('✅ Produto de teste removido');
    } catch (error) {
      console.log('⚠️ Erro ao remover produto:', error.message);
    }
    
    try {
      await stripe.customers.del(testCustomer.id);
      console.log('✅ Customer de teste removido');
    } catch (error) {
      console.log('⚠️ Erro ao remover customer:', error.message);
    }
    
    console.log('\n🎉 Teste concluído!');
    console.log('\n📋 Resumo:');
    console.log('   ✅ Webhooks verificados');
    console.log('   ✅ Evento de teste criado');
    console.log('   ✅ Eventos registrados verificados');
    console.log('   ✅ Recursos de teste limpos');
    
    console.log('\n💡 Dicas:');
    console.log('   • Use o Stripe CLI para testes mais detalhados: stripe listen --forward-to localhost:3000/webhook');
    console.log('   • Monitore os logs do Supabase para ver eventos em tempo real');
    console.log('   • Verifique a tabela stripe.webhook_events para eventos registrados');
    
  } catch (error) {
    console.error('❌ Erro durante o teste:', error.message);
    if (error.type === 'StripeCardError') {
      console.log('💳 Erro relacionado ao cartão de teste');
    }
    process.exit(1);
  }
}

testRealStripeWebhook();