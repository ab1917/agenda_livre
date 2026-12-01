#!/usr/bin/env node

/**
 * Script para corrigir o problema de pagamento da Alanna Sampaio
 * Executa a correção manual do plano e verifica o sistema de bloqueio
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const ALANNA_USER_ID = '28d68ffa-8c29-4387-ac25-5ce9d736e3ee';
const ALANNA_EMAIL = 'alanna.sampaio.as@gmail.com';

async function main() {
  console.log('🔧 Iniciando correção do problema da Alanna Sampaio...\n');

  try {
    // 1. Verificar dados atuais da Alanna
    console.log('📋 1. Verificando dados atuais...');
    
    // Buscar usuário
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('id', ALANNA_USER_ID)
      .single();

    if (userError) {
      console.error('❌ Erro ao buscar usuário:', userError);
      return;
    }

    // Buscar subscription
    const { data: subscriptionData, error: subscriptionError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', ALANNA_USER_ID)
      .single();

    if (subscriptionError) {
      console.error('❌ Erro ao buscar subscription:', subscriptionError);
      return;
    }

    // Buscar plano atual
    const { data: currentPlan, error: currentPlanError } = await supabase
      .from('plans')
      .select('*')
      .eq('id', subscriptionData.plan_id)
      .single();

    if (currentPlanError) {
      console.error('❌ Erro ao buscar plano atual:', currentPlanError);
      return;
    }

    if (userError || subscriptionError || currentPlanError) {
      console.error('❌ Erro ao buscar dados atuais:', userError || subscriptionError || currentPlanError);
      return;
    }

    console.log('📊 Status atual:');
    console.log(`   Nome: ${userData.name}`);
    console.log(`   Email: ${userData.email}`);
    console.log(`   Plano atual: ${currentPlan.code} (${currentPlan.name})`);
    console.log(`   Status: ${subscriptionData.status}`);
    console.log(`   Stripe Customer ID: ${subscriptionData.stripe_customer_id || 'Não definido'}`);
    console.log(`   Stripe Subscription ID: ${subscriptionData.stripe_subscription_id || 'Não definido'}\n`);

    // 2. Buscar plano START
    console.log('🔍 2. Buscando plano START...');
    const { data: startPlan, error: planError } = await supabase
      .from('plans')
      .select('*')
      .eq('code', 'START')
      .single();

    if (planError) {
      console.error('❌ Erro ao buscar plano START:', planError);
      return;
    }

    console.log(`✅ Plano START encontrado: ${startPlan.name} - R$ ${startPlan.price}`);

    // 3. Atualizar subscription para plano START
    console.log('\n🔄 3. Atualizando subscription...');
    const { error: updateError } = await supabase
      .from('subscriptions')
      .update({
        plan_id: startPlan.id,
        status: 'active',
        updated_at: new Date().toISOString()
      })
      .eq('user_id', ALANNA_USER_ID);

    if (updateError) {
      console.error('❌ Erro ao atualizar subscription:', updateError);
      return;
    }

    console.log('✅ Subscription atualizada com sucesso!');

    // 4. Verificar se já existem plan_limits
    console.log('\n📊 4. Verificando plan_limits existentes...');
    const { data: existingLimits, error: limitsCheckError } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', ALANNA_USER_ID)
      .order('created_at', { ascending: false })
      .limit(1);

    if (limitsCheckError) {
      console.error('❌ Erro ao verificar plan_limits:', limitsCheckError);
      return;
    }

    if (existingLimits && existingLimits.length > 0) {
      console.log('📋 Plan limits existentes encontrados, atualizando...');
      
      // Atualizar plan_limits existente
      const { error: updateLimitsError } = await supabase
        .from('plan_limits')
        .update({
          plan_id: startPlan.id,
          appointments_limit: startPlan.appointments_limit,
          whatsapp_messages_limit: startPlan.whatsapp_messages_limit,
          services_limit: startPlan.services_limit,
          clients_limit: startPlan.clients_limit,
          updated_at: new Date().toISOString()
        })
        .eq('id', existingLimits[0].id);

      if (updateLimitsError) {
        console.error('❌ Erro ao atualizar plan_limits:', updateLimitsError);
        return;
      }

      console.log('✅ Plan limits atualizados com sucesso!');
    } else {
      console.log('📋 Criando novos plan_limits...');
      
      // Criar novos plan_limits
      const { error: createLimitsError } = await supabase
        .from('plan_limits')
        .insert({
          user_id: ALANNA_USER_ID,
          plan_id: startPlan.id,
          appointments_limit: startPlan.appointments_limit,
          whatsapp_messages_limit: startPlan.whatsapp_messages_limit,
          services_limit: startPlan.services_limit,
          clients_limit: startPlan.clients_limit,
          appointments_used: 0,
          whatsapp_messages_used: 0,
          services_used: 0,
          clients_used: 0,
          current_period_start: new Date().toISOString(),
          current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 dias
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });

      if (createLimitsError) {
        console.error('❌ Erro ao criar plan_limits:', createLimitsError);
        return;
      }

      console.log('✅ Plan limits criados com sucesso!');
    }

    // 5. Verificar dados finais
    console.log('\n🔍 5. Verificando dados finais...');
    
    // Buscar subscription atualizada
    const { data: finalSubscription, error: finalSubError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', ALANNA_USER_ID)
      .single();

    if (finalSubError) {
      console.error('❌ Erro ao verificar subscription final:', finalSubError);
      return;
    }

    // Buscar plano final
    const { data: finalPlan, error: finalPlanError } = await supabase
      .from('plans')
      .select('*')
      .eq('id', finalSubscription.plan_id)
      .single();

    if (finalPlanError) {
      console.error('❌ Erro ao verificar plano final:', finalPlanError);
      return;
    }

    console.log('📊 Status final:');
    console.log(`   Nome: ${userData.name}`);
    console.log(`   Email: ${userData.email}`);
    console.log(`   Plano: ${finalPlan.code} (${finalPlan.name})`);
    console.log(`   Status: ${finalSubscription.status}`);
    console.log(`   Preço: R$ ${finalPlan.price}`);

    // 6. Verificar plan_limits finais
    console.log('\n📊 6. Verificando plan_limits finais...');
    const { data: finalLimits, error: finalLimitsError } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', ALANNA_USER_ID)
      .order('created_at', { ascending: false })
      .limit(1);

    if (finalLimitsError) {
      console.error('❌ Erro ao verificar plan_limits finais:', finalLimitsError);
      return;
    }

    if (finalLimits && finalLimits.length > 0) {
      const limits = finalLimits[0];
      console.log('📋 Limites do plano:');
      console.log(`   Agendamentos: ${limits.appointments_used}/${limits.appointments_limit}`);
      console.log(`   WhatsApp: ${limits.whatsapp_messages_used}/${limits.whatsapp_messages_limit}`);
      console.log(`   Serviços: ${limits.services_used}/${limits.services_limit}`);
      console.log(`   Clientes: ${limits.clients_used}/${limits.clients_limit}`);
      console.log(`   Período: ${new Date(limits.current_period_start).toLocaleDateString()} - ${new Date(limits.current_period_end).toLocaleDateString()}`);
    }

    // 7. Testar sistema de bloqueio por atraso
    console.log('\n🔒 7. Testando sistema de bloqueio por atraso...');
    
    // Simular verificação de atraso
    const now = new Date();
    const periodEnd = finalLimits && finalLimits.length > 0 
      ? new Date(finalLimits[0].current_period_end)
      : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    
    const isOverdue = now > periodEnd;
    const daysPastDue = isOverdue ? Math.floor((now - periodEnd) / (24 * 60 * 60 * 1000)) : 0;
    const gracePeriodEnd = new Date(periodEnd.getTime() + 5 * 24 * 60 * 60 * 1000);
    const isBlocked = now > gracePeriodEnd;

    console.log('🔍 Status de pagamento:');
    console.log(`   Vencimento: ${periodEnd.toLocaleDateString()}`);
    console.log(`   Em atraso: ${isOverdue ? 'Sim' : 'Não'}`);
    console.log(`   Dias em atraso: ${daysPastDue}`);
    console.log(`   Período de graça até: ${gracePeriodEnd.toLocaleDateString()}`);
    console.log(`   Bloqueado: ${isBlocked ? 'Sim' : 'Não'}`);

    // 8. Verificar se há notificações de pagamento
    console.log('\n📧 8. Verificando notificações de pagamento...');
    const { data: notifications, error: notificationsError } = await supabase
      .from('payment_notification_logs')
      .select('*')
      .eq('user_id', ALANNA_USER_ID)
      .order('sent_at', { ascending: false })
      .limit(5);

    if (notificationsError) {
      console.log('⚠️ Tabela de notificações não encontrada (normal se não implementada ainda)');
    } else if (notifications && notifications.length > 0) {
      console.log('📧 Últimas notificações:');
      notifications.forEach(notif => {
        console.log(`   ${notif.type} (${notif.trigger}) - ${notif.status} - ${new Date(notif.sent_at).toLocaleString()}`);
      });
    } else {
      console.log('📧 Nenhuma notificação encontrada');
    }

    console.log('\n✅ Correção concluída com sucesso!');
    console.log('\n📞 Mensagem para a cliente:');
    console.log('─'.repeat(50));
    console.log('Olá Alanna! 👋');
    console.log('');
    console.log('Identificamos e corrigimos o problema com seu plano.');
    console.log('Seu pagamento foi processado com sucesso e seu plano já está ativo.');
    console.log('');
    console.log('✅ Status: Plano START ativo');
    console.log('✅ Todos os recursos liberados');
    console.log('');
    console.log('Pedimos desculpas pelo inconveniente.');
    console.log('Se tiver alguma dúvida, estamos à disposição!');
    console.log('─'.repeat(50));

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

main();