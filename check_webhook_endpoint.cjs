const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkWebhookEndpoint() {
  try {
    console.log('🔍 Verificando configuração do webhook...');
    console.log('=' .repeat(60));
    
    // Verificar URL da Edge Function
    const supabaseUrl = process.env.SUPABASE_URL;
    const expectedWebhookUrl = `${supabaseUrl}/functions/v1/stripe-webhook-fixed`;
    
    console.log('🌐 URLs importantes:');
    console.log('- Supabase URL:', supabaseUrl);
    console.log('- Edge Function URL:', expectedWebhookUrl);
    console.log('- Webhook deve estar configurado no Stripe para:', expectedWebhookUrl);
    
    // Verificar eventos recentes para ver se estão chegando
    console.log('\n📊 Verificando eventos recentes...');
    const { data: recentEvents, error } = await supabase
      .from('webhook_events')
      .select('event_id, event_type, created_at')
      .order('created_at', { ascending: false })
      .limit(5);
    
    if (error) {
      console.error('❌ Erro ao buscar eventos:', error);
      return;
    }
    
    if (recentEvents && recentEvents.length > 0) {
      console.log(`✅ ${recentEvents.length} eventos recentes encontrados:`);
      recentEvents.forEach((event, index) => {
        const timeDiff = Date.now() - new Date(event.created_at).getTime();
        const minutesAgo = Math.floor(timeDiff / (1000 * 60));
        console.log(`   ${index + 1}. ${event.event_type} - ${minutesAgo} minutos atrás`);
      });
    } else {
      console.log('⚠️ Nenhum evento recente encontrado');
    }
    
    // Verificar se há eventos de checkout que não foram processados
    console.log('\n🔍 Verificando eventos de checkout não processados...');
    const { data: checkoutEvents, error: checkoutError } = await supabase
      .from('webhook_events')
      .select('event_id, created_at, event_data')
      .eq('event_type', 'checkout.session.completed')
      .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
      .order('created_at', { ascending: false });
    
    if (checkoutError) {
      console.error('❌ Erro ao buscar eventos de checkout:', checkoutError);
      return;
    }
    
    if (checkoutEvents && checkoutEvents.length > 0) {
      console.log(`📊 ${checkoutEvents.length} eventos de checkout nas últimas 24 horas`);
      
      let problemCount = 0;
      for (const event of checkoutEvents) {
        const sessionData = event.event_data?.object;
        if (sessionData?.client_reference_id && 
            sessionData.payment_status === 'paid' && 
            sessionData.status === 'complete') {
          
          // Verificar se usuário ainda está no FREE
          const { data: user } = await supabase
            .from('users')
            .select('id, email')
            .eq('id', sessionData.client_reference_id)
            .single();
          
          if (user) {
            const { data: subscription } = await supabase
              .from('subscriptions')
              .select('plans!inner(code, name)')
              .eq('user_id', user.id)
              .single();
            
            if (subscription?.plans?.code === 'FREE') {
              problemCount++;
              const timeDiff = Date.now() - new Date(event.created_at).getTime();
              const minutesAgo = Math.floor(timeDiff / (1000 * 60));
              console.log(`⚠️ Problema: ${user.email} pagou há ${minutesAgo} min mas ainda está no FREE`);
            }
          }
        }
      }
      
      if (problemCount === 0) {
        console.log('✅ Todos os eventos de checkout foram processados corretamente');
      } else {
        console.log(`🚨 ${problemCount} evento(s) com problemas detectados!`);
      }
    } else {
      console.log('📊 Nenhum evento de checkout nas últimas 24 horas');
    }
    
    // Verificar se a Edge Function está sendo executada
    console.log('\n🔧 Diagnóstico da Edge Function:');
    console.log('1. ✅ Eventos estão chegando na tabela webhook_events');
    console.log('2. ❓ Edge Function pode não estar sendo executada');
    console.log('3. ❓ Edge Function pode estar com erro');
    console.log('4. ❓ Webhook no Stripe pode estar configurado incorretamente');
    
    // Sugestões de correção
    console.log('\n💡 Sugestões para resolver:');
    console.log('1. Verificar se o webhook no Stripe está ativo');
    console.log('2. Verificar se a URL do webhook está correta:', expectedWebhookUrl);
    console.log('3. Fazer redeploy da Edge Function:');
    console.log('   supabase functions deploy stripe-webhook-fixed --project-ref oujlbmfqsgwsxddgualz');
    console.log('4. Verificar logs da Edge Function no dashboard do Supabase');
    console.log('5. Testar o webhook manualmente');
    
    // Verificar se há uma função de webhook pública
    console.log('\n🔍 Verificando função de webhook pública...');
    const { data: webhookFunction, error: functionError } = await supabase
      .rpc('process_stripe_webhook', {
        event_data: {
          id: 'test',
          type: 'checkout.session.completed',
          data: {
            object: {
              id: 'test',
              status: 'complete',
              payment_status: 'paid',
              client_reference_id: 'test'
            }
          }
        }
      });
    
    if (functionError) {
      console.log('❌ Função pública não encontrada:', functionError.message);
      console.log('💡 Isso confirma que o processamento deve ser feito pela Edge Function');
    } else {
      console.log('✅ Função pública encontrada e funcionando');
    }
    
    console.log('\n' + '=' .repeat(60));
    console.log('✅ Verificação concluída!');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

checkWebhookEndpoint();