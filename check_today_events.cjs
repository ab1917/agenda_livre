const { createClient } = require('@supabase/supabase-js');
const Stripe = require('stripe');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

async function checkTodayEvents() {
  try {
    console.log('🔍 Verificando eventos de hoje...');
    console.log('=' .repeat(60));
    
    // Data de hoje (início do dia)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayISO = today.toISOString();
    
    console.log(`📅 Buscando eventos desde: ${today.toLocaleString('pt-BR')}`);
    
    // 1. VERIFICAR EVENTOS NA TABELA WEBHOOK_EVENTS
    console.log('\n1. 📊 Eventos na tabela webhook_events de hoje:');
    
    const { data: todayEvents, error: eventsError } = await supabase
      .from('webhook_events')
      .select('*')
      .gte('created_at', todayISO)
      .order('created_at', { ascending: false });
    
    if (eventsError) {
      console.error('❌ Erro ao buscar eventos:', eventsError);
    } else if (!todayEvents || todayEvents.length === 0) {
      console.log('⚠️ Nenhum evento encontrado hoje');
    } else {
      console.log(`✅ Encontrados ${todayEvents.length} eventos hoje:`);
      
      // Agrupar por tipo de evento
      const eventsByType = {};
      todayEvents.forEach(event => {
        if (!eventsByType[event.event_type]) {
          eventsByType[event.event_type] = [];
        }
        eventsByType[event.event_type].push(event);
      });
      
      Object.entries(eventsByType).forEach(([type, events]) => {
        console.log(`\n   📋 ${type}: ${events.length} evento(s)`);
        events.forEach((event, index) => {
          const time = new Date(event.created_at).toLocaleTimeString('pt-BR');
          console.log(`      ${index + 1}. ${event.event_id} - ${time}`);
          
          // Se for checkout.session.completed, mostrar detalhes
          if (type === 'checkout.session.completed') {
            const session = event.event_data?.object;
            if (session) {
              console.log(`         👤 User ID: ${session.client_reference_id}`);
              console.log(`         💳 Customer: ${session.customer}`);
              console.log(`         📝 Subscription: ${session.subscription}`);
              console.log(`         💰 Status: ${session.payment_status}`);
            }
          }
        });
      });
    }
    
    // 2. BUSCAR PAGAMENTOS NO STRIPE DE HOJE
    console.log('\n2. 💳 Pagamentos no Stripe de hoje:');
    
    try {
      // Buscar Payment Intents de hoje
      const paymentIntents = await stripe.paymentIntents.list({
        created: {
          gte: Math.floor(today.getTime() / 1000) // Stripe usa timestamp Unix
        },
        limit: 100
      });
      
      if (paymentIntents.data.length === 0) {
        console.log('⚠️ Nenhum Payment Intent encontrado hoje no Stripe');
      } else {
        console.log(`✅ Encontrados ${paymentIntents.data.length} Payment Intents hoje:`);
        
        paymentIntents.data.forEach((pi, index) => {
          const time = new Date(pi.created * 1000).toLocaleTimeString('pt-BR');
          console.log(`   ${index + 1}. ${pi.id} - ${time}`);
          console.log(`      💰 Valor: ${pi.amount / 100} ${pi.currency.toUpperCase()}`);
          console.log(`      📊 Status: ${pi.status}`);
          if (pi.customer) {
            console.log(`      👤 Customer: ${pi.customer}`);
          }
        });
      }
      
      // Buscar Checkout Sessions de hoje
      console.log('\n   📋 Checkout Sessions de hoje:');
      const checkoutSessions = await stripe.checkout.sessions.list({
        created: {
          gte: Math.floor(today.getTime() / 1000)
        },
        limit: 100
      });
      
      if (checkoutSessions.data.length === 0) {
        console.log('⚠️ Nenhuma Checkout Session encontrada hoje no Stripe');
      } else {
        console.log(`✅ Encontradas ${checkoutSessions.data.length} Checkout Sessions hoje:`);
        
        checkoutSessions.data.forEach((session, index) => {
          const time = new Date(session.created * 1000).toLocaleTimeString('pt-BR');
          console.log(`   ${index + 1}. ${session.id} - ${time}`);
          console.log(`      💰 Valor: ${session.amount_total / 100} ${session.currency?.toUpperCase() || 'N/A'}`);
          console.log(`      📊 Status: ${session.status}`);
          console.log(`      💳 Payment Status: ${session.payment_status}`);
          if (session.customer) {
            console.log(`      👤 Customer: ${session.customer}`);
          }
          if (session.client_reference_id) {
            console.log(`      🆔 User ID: ${session.client_reference_id}`);
          }
        });
      }
      
    } catch (stripeError) {
      console.error('❌ Erro ao buscar dados do Stripe:', stripeError.message);
    }
    
    // 3. VERIFICAR DISCREPÂNCIAS
    console.log('\n3. 🔍 Análise de discrepâncias:');
    
    if (todayEvents && todayEvents.length > 0) {
      const checkoutEvents = todayEvents.filter(e => e.event_type === 'checkout.session.completed');
      
      if (checkoutEvents.length > 0) {
        console.log(`\n📊 Análise de ${checkoutEvents.length} evento(s) de checkout:`);
        
        for (const event of checkoutEvents) {
          const session = event.event_data?.object;
          if (!session || !session.client_reference_id) continue;
          
          console.log(`\n   🔍 Verificando evento ${event.event_id}:`);
          
          // Verificar se o usuário existe e seu plano atual
          const { data: user, error: userError } = await supabase
            .from('users')
            .select('id, email, name')
            .eq('id', session.client_reference_id)
            .single();
          
          if (userError) {
            console.log(`      ❌ Usuário não encontrado: ${userError.message}`);
            continue;
          }
          
          console.log(`      👤 Usuário: ${user.email}`);
          
          // Verificar assinatura
          const { data: subscription, error: subError } = await supabase
            .from('subscriptions')
            .select(`
              *,
              plans:plan_id(code, name, price)
            `)
            .eq('user_id', user.id)
            .single();
          
          if (subError) {
            console.log(`      🚨 PROBLEMA: Usuário sem assinatura após checkout!`);
          } else {
            console.log(`      ✅ Plano atual: ${subscription.plans.code}`);
            console.log(`      📊 Status: ${subscription.status}`);
            
            if (subscription.plans.code === 'FREE') {
              console.log(`      🚨 PROBLEMA: Usuário ainda no plano FREE após pagamento!`);
            }
          }
        }
      }
    }
    
    console.log('\n✅ Verificação concluída!');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

checkTodayEvents();