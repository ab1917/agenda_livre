// Script para verificar o status do pagamento e assinatura do SafetyBr79
// Email: comercial@safetybr79.com.br

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY
);

async function checkPaymentStatus() {
  console.log('🔍 VERIFICANDO STATUS DO PAGAMENTO - SafetyBr79\n');
  console.log('=' .repeat(70));
  
  const userEmail = 'comercial@safetybr79.com.br';
  
  try {
    // 1. Buscar usuário
    console.log(`\n📧 Buscando usuário: ${userEmail}`);
    
    const { data: authUser, error: authError } = await supabase.auth.admin.listUsers();
    
    if (authError) throw authError;
    
    const user = authUser.users.find(u => u.email === userEmail);
    
    if (!user) {
      console.log('❌ Usuário não encontrado');
      return;
    }
    
    console.log(`✅ Usuário encontrado: ${user.id}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Criado em: ${new Date(user.created_at).toLocaleString('pt-BR')}`);
    
    // 2. Buscar profissional
    console.log(`\n\n👤 DADOS DO PROFISSIONAL:`);
    console.log('=' .repeat(70));
    
    const { data: professional, error: profError } = await supabase
      .from('professionals')
      .select('*')
      .eq('user_id', user.id)
      .single();
    
    if (profError) {
      console.log('❌ Erro ao buscar profissional:', profError.message);
      return;
    }
    
    console.log(`\n✅ Profissional: ${professional.name}`);
    console.log(`   ID: ${professional.id}`);
    console.log(`   Plano Atual: ${professional.plan || 'FREE'}`);
    console.log(`   Stripe Customer ID: ${professional.stripe_customer_id || 'N/A'}`);
    console.log(`   Stripe Subscription ID: ${professional.stripe_subscription_id || 'N/A'}`);
    
    // 3. Buscar assinaturas no Stripe
    console.log(`\n\n💳 ASSINATURAS NO STRIPE:`);
    console.log('=' .repeat(70));
    
    const { data: subscriptions, error: subError } = await supabase
      .from('stripe_subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    
    if (subError) {
      console.log('⚠️ Erro ao buscar assinaturas:', subError.message);
    } else if (!subscriptions || subscriptions.length === 0) {
      console.log('⚠️ Nenhuma assinatura encontrada na tabela stripe_subscriptions');
    } else {
      console.log(`\n✅ ${subscriptions.length} assinatura(s) encontrada(s):\n`);
      
      for (const sub of subscriptions) {
        console.log(`   Subscription ID: ${sub.subscription_id}`);
        console.log(`   Status: ${sub.status}`);
        console.log(`   Plano: ${sub.plan_name || 'N/A'}`);
        console.log(`   Valor: R$ ${(sub.amount / 100).toFixed(2)}`);
        console.log(`   Período: ${sub.current_period_start ? new Date(sub.current_period_start).toLocaleDateString('pt-BR') : 'N/A'} até ${sub.current_period_end ? new Date(sub.current_period_end).toLocaleDateString('pt-BR') : 'N/A'}`);
        console.log(`   Criada em: ${new Date(sub.created_at).toLocaleString('pt-BR')}`);
        console.log(`   Atualizada em: ${new Date(sub.updated_at).toLocaleString('pt-BR')}`);
        console.log('');
      }
    }
    
    // 4. Buscar pagamentos
    console.log(`\n💰 PAGAMENTOS:`);
    console.log('=' .repeat(70));
    
    const { data: payments, error: payError } = await supabase
      .from('payments')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10);
    
    if (payError) {
      console.log('⚠️ Erro ao buscar pagamentos:', payError.message);
    } else if (!payments || payments.length === 0) {
      console.log('⚠️ Nenhum pagamento encontrado');
    } else {
      console.log(`\n✅ ${payments.length} pagamento(s) encontrado(s):\n`);
      
      for (const payment of payments) {
        console.log(`   ID: ${payment.id}`);
        console.log(`   Status: ${payment.status}`);
        console.log(`   Plano: ${payment.plan_type || 'N/A'}`);
        console.log(`   Valor: R$ ${payment.amount ? (payment.amount / 100).toFixed(2) : 'N/A'}`);
        console.log(`   Método: ${payment.payment_method || 'N/A'}`);
        console.log(`   Stripe Payment Intent: ${payment.stripe_payment_intent_id || 'N/A'}`);
        console.log(`   Criado em: ${new Date(payment.created_at).toLocaleString('pt-BR')}`);
        console.log('');
      }
    }
    
    // 5. Buscar plan_limits
    console.log(`\n📊 LIMITES DO PLANO (plan_limits):`);
    console.log('=' .repeat(70));
    
    const { data: planLimits, error: limitsError } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('professional_id', professional.id)
      .order('cycle_start_date', { ascending: false })
      .limit(3);
    
    if (limitsError) {
      console.log('⚠️ Erro ao buscar limites:', limitsError.message);
    } else if (!planLimits || planLimits.length === 0) {
      console.log('⚠️ Nenhum registro de limites encontrado');
    } else {
      console.log(`\n✅ ${planLimits.length} ciclo(s) encontrado(s):\n`);
      
      for (const limit of planLimits) {
        console.log(`   Ciclo: ${new Date(limit.cycle_start_date).toLocaleDateString('pt-BR')} até ${new Date(limit.cycle_end_date).toLocaleDateString('pt-BR')}`);
        console.log(`   Agendamentos: ${limit.appointments_used}/${limit.appointments_limit}`);
        console.log(`   Serviços: ${limit.services_used}/${limit.services_limit}`);
        console.log(`   WhatsApp: ${limit.whatsapp_sent}/${limit.whatsapp_limit}`);
        console.log(`   Clientes: ${limit.clients_used || 0}/${limit.clients_limit}`);
        console.log('');
      }
    }
    
    // 6. Verificar webhooks do Stripe
    console.log(`\n🔔 WEBHOOKS DO STRIPE (últimos 10):`);
    console.log('=' .repeat(70));
    
    const { data: webhooks, error: webhookError } = await supabase
      .from('stripe_webhook_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10);
    
    if (webhookError) {
      console.log('⚠️ Erro ao buscar webhooks:', webhookError.message);
    } else if (!webhooks || webhooks.length === 0) {
      console.log('⚠️ Nenhum webhook encontrado');
    } else {
      console.log(`\n✅ ${webhooks.length} webhook(s) recente(s):\n`);
      
      for (const webhook of webhooks) {
        console.log(`   Tipo: ${webhook.event_type}`);
        console.log(`   Status: ${webhook.status || 'N/A'}`);
        console.log(`   Data: ${new Date(webhook.created_at).toLocaleString('pt-BR')}`);
        
        if (webhook.event_data) {
          try {
            const eventData = typeof webhook.event_data === 'string' 
              ? JSON.parse(webhook.event_data) 
              : webhook.event_data;
            
            if (eventData.customer) {
              console.log(`   Customer: ${eventData.customer}`);
            }
            if (eventData.subscription) {
              console.log(`   Subscription: ${eventData.subscription}`);
            }
          } catch (e) {
            // Ignorar erro de parse
          }
        }
        
        console.log('');
      }
    }
    
    // 7. DIAGNÓSTICO
    console.log(`\n\n🎯 DIAGNÓSTICO:`);
    console.log('=' .repeat(70));
    
    const issues = [];
    
    // Verificar se tem Stripe Customer ID
    if (!professional.stripe_customer_id) {
      issues.push('❌ Profissional não tem Stripe Customer ID');
    } else {
      console.log(`✅ Stripe Customer ID presente: ${professional.stripe_customer_id}`);
    }
    
    // Verificar se tem Stripe Subscription ID
    if (!professional.stripe_subscription_id) {
      issues.push('❌ Profissional não tem Stripe Subscription ID');
    } else {
      console.log(`✅ Stripe Subscription ID presente: ${professional.stripe_subscription_id}`);
    }
    
    // Verificar se tem assinatura ativa
    const activeSubscription = subscriptions?.find(s => s.status === 'active');
    if (!activeSubscription) {
      issues.push('❌ Nenhuma assinatura ATIVA encontrada na tabela stripe_subscriptions');
    } else {
      console.log(`✅ Assinatura ativa encontrada: ${activeSubscription.subscription_id}`);
    }
    
    // Verificar se tem pagamento bem-sucedido
    const successfulPayment = payments?.find(p => p.status === 'succeeded' || p.status === 'paid');
    if (!successfulPayment) {
      issues.push('❌ Nenhum pagamento bem-sucedido encontrado');
    } else {
      console.log(`✅ Pagamento bem-sucedido encontrado: ${successfulPayment.id}`);
      console.log(`   Plano pago: ${successfulPayment.plan_type}`);
      console.log(`   Data: ${new Date(successfulPayment.created_at).toLocaleString('pt-BR')}`);
    }
    
    // Verificar se plano foi atualizado
    if (professional.plan === 'free' || !professional.plan) {
      issues.push(`❌ Plano do profissional ainda está como FREE (deveria ser ${successfulPayment?.plan_type || 'START/PRO'})`);
    } else {
      console.log(`✅ Plano atualizado: ${professional.plan}`);
    }
    
    // Verificar webhooks recentes
    const recentWebhooks = webhooks?.filter(w => {
      const webhookDate = new Date(w.created_at);
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      return webhookDate > oneDayAgo;
    });
    
    if (!recentWebhooks || recentWebhooks.length === 0) {
      issues.push('⚠️ Nenhum webhook recente (últimas 24h)');
    } else {
      console.log(`✅ ${recentWebhooks.length} webhook(s) recente(s) nas últimas 24h`);
    }
    
    // Resumo de problemas
    if (issues.length > 0) {
      console.log(`\n\n⚠️ PROBLEMAS IDENTIFICADOS:\n`);
      issues.forEach(issue => console.log(`   ${issue}`));
    } else {
      console.log(`\n\n✅ Nenhum problema identificado - sistema funcionando corretamente`);
    }
    
    // Recomendações
    console.log(`\n\n💡 RECOMENDAÇÕES:\n`);
    
    if (!professional.stripe_customer_id || !professional.stripe_subscription_id) {
      console.log(`   1. Verificar se webhook do Stripe foi recebido`);
      console.log(`   2. Verificar logs da Supabase Edge Function (stripe-webhook-enhanced)`);
      console.log(`   3. Reprocessar webhook manualmente se necessário`);
    }
    
    if (professional.plan === 'free' && successfulPayment) {
      console.log(`   1. Atualizar plano manualmente para ${successfulPayment.plan_type}`);
      console.log(`   2. Criar/atualizar registro em plan_limits`);
      console.log(`   3. Verificar por que webhook não atualizou o plano`);
    }
    
  } catch (error) {
    console.error('\n❌ Erro:', error.message);
    console.error('\nDetalhes:', error);
  }
}

checkPaymentStatus()
  .then(() => {
    console.log('\n✅ Verificação concluída!');
    process.exit(0);
  })
  .catch(error => {
    console.error('\n❌ Erro:', error);
    process.exit(1);
  });
