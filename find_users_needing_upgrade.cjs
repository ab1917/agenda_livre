const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function findUsersNeedingUpgrade() {
  try {
    console.log('🔍 Procurando usuários que precisam de upgrade de plano...');
    console.log('=' .repeat(60));
    
    // 1. Buscar plano FREE
    const { data: freePlan, error: freePlanError } = await supabase
      .from('plans')
      .select('id')
      .eq('code', 'FREE')
      .single();
    
    if (freePlanError) {
      console.error('❌ Erro ao buscar plano FREE:', freePlanError);
      return;
    }
    
    // 2. Buscar usuários com plano FREE
    const { data: freeSubscriptions, error: freeError } = await supabase
      .from('subscriptions')
      .select('user_id, plan_id, status, stripe_customer_id, stripe_subscription_id')
      .eq('plan_id', freePlan.id)
      .eq('status', 'active');
    
    if (freeError) {
      console.error('❌ Erro ao buscar assinaturas FREE:', freeError);
      return;
    }
    
    console.log(`📊 Encontradas ${freeSubscriptions?.length || 0} assinaturas no plano FREE`);
    
    if (!freeSubscriptions || freeSubscriptions.length === 0) {
      console.log('✅ Todos os usuários estão em planos pagos!');
      return;
    }
    
    // 3. Para cada usuário FREE, verificar se há eventos de checkout
    for (const subscription of freeSubscriptions) {
      const userId = subscription.user_id;
      
      // Buscar dados do usuário
      const { data: user, error: userError } = await supabase
        .from('users')
        .select('email, name')
        .eq('id', userId)
        .single();
      
      if (userError) {
        console.log(`❌ Erro ao buscar usuário ${userId}: ${userError.message}`);
        continue;
      }
      
      console.log(`\n👤 Verificando usuário: ${user.email} (${userId})`);
      
      // Buscar eventos de checkout para este usuário
      const { data: checkoutEvents, error: eventError } = await supabase
        .from('webhook_events')
        .select('*')
        .eq('event_type', 'checkout.session.completed')
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()) // últimos 30 dias
        .order('created_at', { ascending: false });
      
      if (eventError) {
        console.log(`❌ Erro ao buscar eventos: ${eventError.message}`);
        continue;
      }
      
      // Filtrar eventos que correspondem a este usuário
      const userEvents = checkoutEvents?.filter(event => {
        const session = event.event_data?.object;
        return session?.client_reference_id === userId;
      }) || [];
      
      if (userEvents.length > 0) {
        console.log(`🚨 PROBLEMA ENCONTRADO!`);
        console.log(`   - Usuário tem ${userEvents.length} evento(s) de checkout`);
        console.log(`   - Mas ainda está no plano FREE`);
        
        // Mostrar detalhes dos eventos
        userEvents.forEach((event, index) => {
          const session = event.event_data?.object;
          console.log(`   📋 Evento ${index + 1}:`);
          console.log(`      - ID: ${event.event_id}`);
          console.log(`      - Data: ${event.created_at}`);
          console.log(`      - Customer: ${session?.customer}`);
          console.log(`      - Subscription: ${session?.subscription}`);
          console.log(`      - Status: ${session?.status}`);
          console.log(`      - Payment Status: ${session?.payment_status}`);
        });
        
        // Verificar se há assinatura no Stripe para este customer
        const latestEvent = userEvents[0];
        const session = latestEvent.event_data?.object;
        
        if (session?.customer && session?.subscription) {
          console.log(`\n🔧 Aplicando correção para este usuário...`);
          
          // Buscar o plano START
          const { data: startPlan, error: planError } = await supabase
            .from('plans')
            .select('id')
            .eq('code', 'START')
            .single();
          
          if (planError) {
            console.log(`❌ Erro ao buscar plano START: ${planError.message}`);
            continue;
          }
          
          // Atualizar a assinatura
          const { error: updateError } = await supabase
            .from('subscriptions')
            .update({
              plan_id: startPlan.id,
              stripe_customer_id: session.customer,
              stripe_subscription_id: session.subscription,
              status: 'active'
            })
            .eq('user_id', userId);
          
          if (updateError) {
            console.log(`❌ Erro ao atualizar assinatura: ${updateError.message}`);
          } else {
            console.log(`✅ Assinatura atualizada com sucesso!`);
            
            // Criar limites do plano
            const { error: limitsError } = await supabase.rpc('create_plan_limits_for_user', {
              p_user_id: userId,
              p_plan_id: startPlan.id
            });
            
            if (limitsError) {
              console.log(`⚠️ Aviso ao criar limites: ${limitsError.message}`);
            } else {
              console.log(`✅ Limites do plano criados!`);
            }
          }
        }
      } else {
        console.log(`✅ Usuário no plano FREE sem eventos de checkout recentes`);
      }
    }
    
    console.log('\n' + '=' .repeat(60));
    console.log('🎉 Verificação concluída!');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

findUsersNeedingUpgrade();