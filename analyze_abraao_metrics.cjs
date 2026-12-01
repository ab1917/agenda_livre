const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const PROFESSIONAL_ID = 'cfa132bd-c693-44ab-9ea0-f9bcb715cdcd';
const USER_ID = '652ae3c8-7343-460b-9b3f-a5f6932942c7';

async function analyzeAbraaoMetrics() {
  console.log('🔍 Analisando estrutura das tabelas para Abraão Silva...');
  
  try {
    // 1. Verificar estrutura da tabela subscriptions
    console.log('\n💳 ESTRUTURA DA TABELA SUBSCRIPTIONS:');
    const { data: subscriptions, error: subError } = await supabase
      .from('subscriptions')
      .select('*')
      .limit(1);
    
    if (subscriptions && subscriptions.length > 0) {
      console.log('Colunas disponíveis:', Object.keys(subscriptions[0]));
    } else {
      console.log('Tabela vazia ou erro:', subError?.message);
    }
    
    // 2. Verificar estrutura da tabela plan_limits
    console.log('\n📊 ESTRUTURA DA TABELA PLAN_LIMITS:');
    const { data: planLimits, error: planError } = await supabase
      .from('plan_limits')
      .select('*')
      .limit(1);
    
    if (planLimits && planLimits.length > 0) {
      console.log('Colunas disponíveis:', Object.keys(planLimits[0]));
    } else {
      console.log('Tabela vazia ou erro:', planError?.message);
    }
    
    // 3. Verificar estrutura da tabela stripe_payments
    console.log('\n💰 ESTRUTURA DA TABELA STRIPE_PAYMENTS:');
    const { data: stripePayments, error: stripeError } = await supabase
      .from('stripe_payments')
      .select('*')
      .limit(1);
    
    if (stripePayments && stripePayments.length > 0) {
      console.log('Colunas disponíveis:', Object.keys(stripePayments[0]));
    } else {
      console.log('Tabela vazia ou erro:', stripeError?.message);
    }
    
    // 4. Buscar dados existentes do usuário
    console.log('\n👤 DADOS EXISTENTES DO USUÁRIO:');
    
    const { data: userSubs } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', USER_ID);
    
    console.log('Subscriptions encontradas:', userSubs?.length || 0);
    if (userSubs && userSubs.length > 0) {
      userSubs.forEach((sub, index) => {
        console.log(`Subscription ${index + 1}:`, {
          status: sub.status,
          plan_id: sub.plan_id,
          current_period_start: sub.current_period_start,
          current_period_end: sub.current_period_end
        });
      });
    }
    
    const { data: userPlanLimits } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', USER_ID);
    
    console.log('Plan limits encontrados:', userPlanLimits?.length || 0);
    if (userPlanLimits && userPlanLimits.length > 0) {
      userPlanLimits.forEach((plan, index) => {
        console.log(`Plan limit ${index + 1}:`, {
          appointments_used: plan.appointments_used,
          appointments_limit: plan.appointments_limit,
          whatsapp_messages_used: plan.whatsapp_messages_used,
          whatsapp_messages_limit: plan.whatsapp_messages_limit
        });
      });
    }
    
    // 5. Calcular métricas atuais
    console.log('\n📈 MÉTRICAS ATUAIS DO PROFISSIONAL:');
    
    const currentDate = new Date();
    const currentMonth = currentDate.toISOString().substring(0, 7);
    const firstDay = `${currentMonth}-01`;
    const lastDay = `${currentMonth}-31T23:59:59`;
    
    // Agendamentos do mês
    const { data: monthlyAppointments } = await supabase
      .from('appointments')
      .select('*')
      .eq('professional_id', PROFESSIONAL_ID)
      .gte('created_at', firstDay)
      .lte('created_at', lastDay);
    
    console.log('Agendamentos do mês atual:', monthlyAppointments?.length || 0);
    
    // Mensagens WhatsApp do mês
    const { data: monthlyWhatsApp } = await supabase
      .from('automation_logs')
      .select('*')
      .eq('professional_id', PROFESSIONAL_ID)
      .eq('status', 'success')
      .gte('created_at', firstDay)
      .lte('created_at', lastDay);
    
    console.log('Mensagens WhatsApp do mês:', monthlyWhatsApp?.length || 0);
    
    // Total de serviços
    const { data: totalServices } = await supabase
      .from('services')
      .select('*')
      .eq('professional_id', PROFESSIONAL_ID);
    
    console.log('Total de serviços:', totalServices?.length || 0);
    
    // Total de clientes
    const { data: totalClients } = await supabase
      .from('clients')
      .select('*')
      .eq('professional_id', PROFESSIONAL_ID);
    
    console.log('Total de clientes:', totalClients?.length || 0);
    
  } catch (error) {
    console.error('❌ Erro:', error);
  }
}

analyzeAbraaoMetrics();