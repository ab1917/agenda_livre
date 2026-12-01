const https = require('https');
const crypto = require('crypto');
require('dotenv').config();

async function testEdgeFunctionDirect() {
  try {
    console.log('🧪 Testando Edge Function diretamente...');
    console.log('=' .repeat(60));
    
    // Criar um evento de teste
    const testEvent = {
      id: 'evt_test_direct_' + Date.now(),
      object: 'event',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_test_direct_' + Date.now(),
          object: 'checkout.session',
          status: 'complete',
          payment_status: 'paid',
          client_reference_id: 'aa3f6c17-202f-481a-b040-feeae9118d33', // ID do usuário existente
          customer: 'cus_test_direct_' + Date.now(),
          subscription: 'sub_test_direct_' + Date.now(),
          amount_total: 2490,
          currency: 'brl'
        }
      }
    };
    
    const payload = JSON.stringify(testEvent);
    console.log('📋 Payload do teste:');
    console.log('- Event ID:', testEvent.id);
    console.log('- Type:', testEvent.type);
    console.log('- Client Reference ID:', testEvent.data.object.client_reference_id);
    
    // Criar assinatura do webhook
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) {
      console.error('❌ STRIPE_WEBHOOK_SECRET não encontrado no .env');
      return;
    }
    
    const timestamp = Math.floor(Date.now() / 1000);
    const signedPayload = `${timestamp}.${payload}`;
    const signature = crypto
      .createHmac('sha256', webhookSecret)
      .update(signedPayload, 'utf8')
      .digest('hex');
    
    const stripeSignature = `t=${timestamp},v1=${signature}`;
    
    console.log('\n🔐 Assinatura criada:', stripeSignature.substring(0, 50) + '...');
    
    // URL da Edge Function
    const supabaseUrl = process.env.SUPABASE_URL;
    const functionUrl = `${supabaseUrl}/functions/v1/stripe-webhook-fixed`;
    
    console.log('\n🌐 Testando URL:', functionUrl);
    
    // Fazer requisição para a Edge Function
    const options = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'stripe-signature': stripeSignature,
        'Authorization': `Bearer ${process.env.SUPABASE_ANON_KEY}`
      }
    };
    
    console.log('\n📤 Enviando requisição...');
    
    const response = await fetch(functionUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'stripe-signature': stripeSignature,
        'Authorization': `Bearer ${process.env.SUPABASE_ANON_KEY}`
      },
      body: payload
    });
    
    console.log('\n📥 Resposta recebida:');
    console.log('- Status:', response.status);
    console.log('- Status Text:', response.statusText);
    
    const responseText = await response.text();
    console.log('- Body:', responseText);
    
    if (response.ok) {
      console.log('\n✅ Edge Function respondeu com sucesso!');
      
      // Verificar se o evento foi registrado
      const { createClient } = require('@supabase/supabase-js');
      const supabase = createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY
      );
      
      console.log('\n🔍 Verificando se o evento foi registrado...');
      const { data: registeredEvent, error } = await supabase
        .from('webhook_events')
        .select('*')
        .eq('event_id', testEvent.id)
        .single();
      
      if (error) {
        console.log('❌ Evento não foi registrado:', error.message);
      } else {
        console.log('✅ Evento foi registrado com sucesso!');
        console.log('- ID:', registeredEvent.event_id);
        console.log('- Type:', registeredEvent.event_type);
        console.log('- Created:', registeredEvent.created_at);
      }
      
      // Verificar se a assinatura foi atualizada
      console.log('\n🔍 Verificando se a assinatura foi processada...');
      const { data: subscription, error: subError } = await supabase
        .from('subscriptions')
        .select(`
          plan_id,
          status,
          stripe_customer_id,
          stripe_subscription_id,
          updated_at,
          plans!inner(code, name)
        `)
        .eq('user_id', testEvent.data.object.client_reference_id)
        .single();
      
      if (subError) {
        console.log('❌ Erro ao verificar assinatura:', subError.message);
      } else {
        console.log('✅ Assinatura encontrada:');
        console.log('- Plano:', subscription.plans.name, '(' + subscription.plans.code + ')');
        console.log('- Status:', subscription.status);
        console.log('- Stripe Customer:', subscription.stripe_customer_id);
        console.log('- Stripe Subscription:', subscription.stripe_subscription_id);
        console.log('- Atualizada em:', subscription.updated_at);
        
        // Verificar se foi atualizada recentemente (últimos 5 minutos)
        const updatedAt = new Date(subscription.updated_at);
        const now = new Date();
        const diffMinutes = (now.getTime() - updatedAt.getTime()) / (1000 * 60);
        
        if (diffMinutes < 5) {
          console.log('🎉 Assinatura foi atualizada recentemente! Edge Function está funcionando!');
        } else {
          console.log('⚠️ Assinatura não foi atualizada recentemente. Pode haver problema.');
        }
      }
      
    } else {
      console.log('\n❌ Edge Function retornou erro!');
      console.log('💡 Possíveis causas:');
      console.log('1. Edge Function não está deployada');
      console.log('2. Erro na assinatura do webhook');
      console.log('3. Erro interno na função');
      console.log('4. Configuração incorreta');
    }
    
    console.log('\n' + '=' .repeat(60));
    console.log('✅ Teste direto concluído!');
    
  } catch (error) {
    console.error('❌ Erro no teste:', error);
  }
}

testEdgeFunctionDirect();