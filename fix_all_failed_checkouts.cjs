const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function fixAllFailedCheckouts() {
  try {
    console.log('🔧 Corrigindo todos os checkouts que falharam...');
    console.log('=' .repeat(60));
    
    // Buscar todos os eventos de checkout dos últimos 7 dias
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const { data: events, error } = await supabase
      .from('webhook_events')
      .select('*')
      .eq('event_type', 'checkout.session.completed')
      .gte('created_at', sevenDaysAgo.toISOString())
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('❌ Erro ao buscar eventos:', error);
      return;
    }
    
    console.log(`📊 Encontrados ${events.length} eventos de checkout nos últimos 7 dias`);
    
    let processedCount = 0;
    let successCount = 0;
    let errorCount = 0;
    let skippedCount = 0;
    
    // Buscar plano START
    const { data: startPlan, error: planError } = await supabase
      .from('plans')
      .select('*')
      .eq('code', 'START')
      .single();
    
    if (planError) {
      console.log(`❌ Erro ao buscar plano START: ${planError.message}`);
      return;
    }
    
    for (const event of events) {
      processedCount++;
      
      console.log(`\n${'='.repeat(50)}`);
      console.log(`🔄 Processando evento ${processedCount}/${events.length}: ${event.id}`);
      console.log(`📅 Data: ${new Date(event.created_at).toLocaleString('pt-BR')}`);
      
      try {
        // Os dados da sessão estão em event.event_data.object
        const sessionData = event.event_data?.object;
        
        if (!sessionData) {
          console.log('⚠️ Dados da sessão não encontrados, pulando...');
          skippedCount++;
          continue;
        }
        
        console.log(`👤 Client Reference ID: ${sessionData.client_reference_id}`);
        console.log(`💰 Payment Status: ${sessionData.payment_status}`);
        
        if (sessionData.payment_status !== 'paid') {
          console.log('⚠️ Pagamento não foi confirmado, pulando...');
          skippedCount++;
          continue;
        }
        
        if (!sessionData.client_reference_id) {
          console.log('⚠️ Sem client_reference_id, pulando...');
          skippedCount++;
          continue;
        }
        
        // Buscar usuário
        const { data: user, error: userError } = await supabase
          .from('users')
          .select('id, email, name')
          .eq('id', sessionData.client_reference_id)
          .single();
        
        if (userError) {
          console.log(`❌ Erro ao buscar usuário: ${userError.message}`);
          errorCount++;
          continue;
        }
        
        console.log(`👤 Usuário: ${user.email}`);
        
        // Verificar assinatura atual
        const { data: currentSubscription, error: subError } = await supabase
          .from('subscriptions')
          .select(`
            *,
            plans!inner(id, name, code)
          `)
          .eq('user_id', user.id)
          .single();
        
        if (subError && subError.code !== 'PGRST116') {
          console.log(`❌ Erro ao buscar assinatura: ${subError.message}`);
          errorCount++;
          continue;
        }
        
        if (currentSubscription) {
          console.log(`📋 Plano atual: ${currentSubscription.plans.name} (${currentSubscription.plans.code})`);
          
          // Se já está no plano START ou superior, pular
          if (currentSubscription.plans.code !== 'FREE') {
            console.log('✅ Usuário já está em plano pago, pulando...');
            skippedCount++;
            continue;
          }
          
          console.log('🔄 Atualizando de FREE para START...');
          
          // Atualizar assinatura existente
          const { error: updateError } = await supabase
            .from('subscriptions')
            .update({
              plan_id: startPlan.id,
              status: 'active',
              stripe_customer_id: sessionData.customer,
              stripe_subscription_id: sessionData.subscription,
              updated_at: new Date().toISOString()
            })
            .eq('user_id', user.id);
          
          if (updateError) {
            console.log(`❌ Erro ao atualizar assinatura: ${updateError.message}`);
            errorCount++;
            continue;
          }
          
        } else {
          console.log('📋 Criando nova assinatura...');
          
          // Criar nova assinatura
          const { error: createError } = await supabase
            .from('subscriptions')
            .insert({
              user_id: user.id,
              plan_id: startPlan.id,
              status: 'active',
              stripe_customer_id: sessionData.customer,
              stripe_subscription_id: sessionData.subscription
            });
          
          if (createError) {
            console.log(`❌ Erro ao criar assinatura: ${createError.message}`);
            errorCount++;
            continue;
          }
        }
        
        // Verificar/criar limites do plano
        const { data: existingLimits, error: limitsError } = await supabase
          .from('plan_limits')
          .select('*')
          .eq('user_id', user.id);
        
        if (!limitsError && !existingLimits.length) {
          console.log('📊 Criando limites do plano...');
          
          const { error: limitsCreateError } = await supabase
            .from('plan_limits')
            .insert({
              user_id: user.id,
              plan_id: startPlan.id,
              max_appointments: 100,
              max_clients: 50,
              max_services: 20,
              max_automations: 5
            });
          
          if (limitsCreateError) {
            console.log(`⚠️ Erro ao criar limites: ${limitsCreateError.message}`);
          }
        }
        
        console.log('✅ Checkout corrigido com sucesso!');
        successCount++;
        
      } catch (err) {
        console.log(`❌ Erro ao processar evento: ${err.message}`);
        errorCount++;
      }
    }
    
    console.log('\n' + '='.repeat(60));
    console.log('📊 RESUMO DA CORREÇÃO:');
    console.log(`- Total de eventos processados: ${processedCount}`);
    console.log(`- Sucessos: ${successCount}`);
    console.log(`- Erros: ${errorCount}`);
    console.log(`- Pulados: ${skippedCount}`);
    console.log('\n✅ Correção de todos os checkouts concluída!');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

fixAllFailedCheckouts();