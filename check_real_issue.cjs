const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkRealIssue() {
  try {
    console.log('🔍 Verificando problema real de mudança de plano...');
    console.log('=' .repeat(60));
    
    // 1. Buscar todos os usuários
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select('id, email');
    
    if (usersError) {
      console.error('❌ Erro ao buscar usuários:', usersError);
      return;
    }
    
    // 2. Buscar todas as assinaturas com planos
    const { data: subscriptions, error: subsError } = await supabase
      .from('subscriptions')
      .select(`
        id,
        user_id,
        plan_id,
        status,
        stripe_customer_id,
        stripe_subscription_id,
        updated_at,
        plans (
          code,
          name
        )
      `);
    
    if (subsError) {
      console.error('❌ Erro ao buscar assinaturas:', subsError);
      return;
    }
    
    // 3. Combinar dados
    const usersWithSubscriptions = users.map(user => {
      const userSubscription = subscriptions.find(sub => sub.user_id === user.id);
      return {
        ...user,
        subscription: userSubscription
      };
    });
    
    console.log('👥 Usuários encontrados:', users.length);
    console.log('📋 Assinaturas encontradas:', subscriptions.length);
    
    // 4. Buscar eventos de checkout dos últimos 7 dias
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const { data: checkoutEvents, error: eventsError } = await supabase
      .from('webhook_events')
      .select('*')
      .eq('event_type', 'checkout.session.completed')
      .gte('created_at', sevenDaysAgo.toISOString())
      .order('created_at', { ascending: false });
    
    if (eventsError) {
      console.error('❌ Erro ao buscar eventos:', eventsError);
      return;
    }
    
    console.log('📋 Eventos de checkout dos últimos 7 dias:', checkoutEvents.length);
    
    // 3. Analisar cada evento e verificar se o usuário foi atualizado
    console.log('\n🔍 Analisando eventos de checkout...');
    
    let processedEvents = 0;
    let failedEvents = 0;
    let usersStillOnFree = [];
    
    for (const event of checkoutEvents) {
      const sessionData = event.event_data?.object;
      
      if (!sessionData || !sessionData.client_reference_id) {
        console.log(`⚠️ Evento ${event.event_id}: Dados insuficientes`);
        continue;
      }
      
      // Verificar se é um UUID válido
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(sessionData.client_reference_id)) {
        console.log(`⚠️ Evento ${event.event_id}: Client reference ID inválido`);
        continue;
      }
      
      // Buscar o usuário
      const user = usersWithSubscriptions.find(u => u.id === sessionData.client_reference_id);
      
      if (!user) {
        console.log(`⚠️ Evento ${event.event_id}: Usuário não encontrado`);
        continue;
      }
      
      const subscription = user.subscription;
      const planCode = subscription?.plans?.code || 'UNKNOWN';
      
      console.log(`\n📋 Evento ${event.event_id}:`);
      console.log(`   - Usuário: ${user.email}`);
      console.log(`   - Plano atual: ${planCode}`);
      console.log(`   - Status pagamento: ${sessionData.payment_status}`);
      console.log(`   - Status sessão: ${sessionData.status}`);
      console.log(`   - Data evento: ${event.created_at}`);
      console.log(`   - Data atualização assinatura: ${subscription?.updated_at}`);
      
      processedEvents++;
      
      // Verificar se o pagamento foi bem-sucedido mas o usuário ainda está no FREE
      if (sessionData.payment_status === 'paid' && 
          sessionData.status === 'complete' && 
          planCode === 'FREE') {
        failedEvents++;
        usersStillOnFree.push({
          email: user.email,
          eventId: event.event_id,
          eventDate: event.created_at,
          subscriptionUpdated: subscription?.updated_at
        });
        console.log(`   ❌ PROBLEMA: Usuário pagou mas ainda está no plano FREE!`);
      } else if (sessionData.payment_status === 'paid' && 
                 sessionData.status === 'complete' && 
                 planCode !== 'FREE') {
        console.log(`   ✅ OK: Usuário foi atualizado para plano pago`);
      }
    }
    
    // 4. Verificar se há usuários que pagaram recentemente mas ainda estão no FREE
    console.log('\n' + '=' .repeat(60));
    console.log('📊 RESUMO DA ANÁLISE:');
    console.log(`- Eventos processados: ${processedEvents}`);
    console.log(`- Eventos com falha: ${failedEvents}`);
    console.log(`- Usuários ainda no FREE após pagamento: ${usersStillOnFree.length}`);
    
    if (usersStillOnFree.length > 0) {
      console.log('\n❌ USUÁRIOS COM PROBLEMA:');
      usersStillOnFree.forEach((user, index) => {
        console.log(`   ${index + 1}. ${user.email}`);
        console.log(`      - Evento: ${user.eventId}`);
        console.log(`      - Data pagamento: ${user.eventDate}`);
        console.log(`      - Última atualização: ${user.subscriptionUpdated}`);
      });
      
      console.log('\n🔧 AÇÕES NECESSÁRIAS:');
      console.log('1. Processar manualmente estes usuários');
      console.log('2. Verificar por que a Edge Function não processou');
      console.log('3. Corrigir a configuração do webhook no Stripe');
    } else {
      console.log('\n✅ Todos os usuários que pagaram foram atualizados corretamente!');
    }
    
    // 5. Verificar status geral dos usuários
    console.log('\n📊 STATUS GERAL DOS USUÁRIOS:');
    const planCounts = {};
    
    usersWithSubscriptions.forEach(user => {
      const planCode = user.subscription?.plans?.code || 'SEM_ASSINATURA';
      planCounts[planCode] = (planCounts[planCode] || 0) + 1;
    });
    
    Object.entries(planCounts).forEach(([plan, count]) => {
      console.log(`- ${plan}: ${count} usuários`);
    });
    
    // 6. Verificar eventos mais recentes
    console.log('\n📋 ÚLTIMOS 3 EVENTOS DE CHECKOUT:');
    checkoutEvents.slice(0, 3).forEach((event, index) => {
      const sessionData = event.event_data?.object;
      console.log(`\n${index + 1}. Evento ${event.event_id}:`);
      console.log(`   - Data: ${event.created_at}`);
      console.log(`   - Payment Status: ${sessionData?.payment_status || 'N/A'}`);
      console.log(`   - Session Status: ${sessionData?.status || 'N/A'}`);
      console.log(`   - Client Ref ID: ${sessionData?.client_reference_id || 'N/A'}`);
    });
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

checkRealIssue();