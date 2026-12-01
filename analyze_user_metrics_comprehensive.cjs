const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const USER_ID = 'cfa132bd-c693-44ab-9ea0-f9bcb715cdcd';

async function analyzeUserMetrics() {
  console.log('🔍 Analisando métricas completas do usuário:', USER_ID);
  
  try {
    // 1. Dados básicos do usuário
    const { data: userData, error: userError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', USER_ID)
      .single();
    
    if (userError) {
      console.error('❌ Erro ao buscar usuário:', userError);
      return;
    }
    
    console.log('\n📊 DADOS DO USUÁRIO:');
    console.log('Nome:', userData.full_name);
    console.log('Email:', userData.email);
    console.log('Criado em:', userData.created_at);
    
    // 2. Dados de assinatura
    const { data: subscriptionData, error: subError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', USER_ID)
      .order('created_at', { ascending: false })
      .limit(1);
    
    console.log('\n💳 DADOS DE ASSINATURA:');
    if (subscriptionData && subscriptionData.length > 0) {
      const sub = subscriptionData[0];
      console.log('Status:', sub.status);
      console.log('Plano:', sub.plan_id);
      console.log('Período atual:', sub.current_period_start, 'até', sub.current_period_end);
      console.log('Data de cobrança:', sub.billing_date);
      console.log('Criado em:', sub.created_at);
    } else {
      console.log('❌ Nenhuma assinatura encontrada');
    }
    
    // 3. Plan limits
    const { data: planLimitsData, error: planError } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', USER_ID);  
  
    console.log('\n📋 PLAN LIMITS:');
    if (planLimitsData && planLimitsData.length > 0) {
      planLimitsData.forEach((limit, index) => {
        console.log(`\n--- Plan Limit ${index + 1} ---`);
        console.log('ID:', limit.id);
        console.log('Período:', limit.billing_cycle_start, 'até', limit.billing_cycle_end);
        console.log('Agendamentos:', `${limit.appointments_used}/${limit.appointments_limit}`);
        console.log('Mensagens WhatsApp:', `${limit.whatsapp_messages_used}/${limit.whatsapp_messages_limit}`);
        console.log('Serviços:', `${limit.services_used}/${limit.services_limit}`);
        console.log('Clientes:', `${limit.clients_used}/${limit.clients_limit}`);
        console.log('Criado em:', limit.created_at);
        console.log('Atualizado em:', limit.updated_at);
      });
    } else {
      console.log('❌ Nenhum plan_limits encontrado');
    }
    
    // 4. Stripe payments
    const { data: stripePayments, error: stripeError } = await supabase
      .from('stripe_payments')
      .select('*')
      .eq('user_id', USER_ID)
      .order('created_at', { ascending: false });
    
    console.log('\n💰 PAGAMENTOS STRIPE:');
    if (stripePayments && stripePayments.length > 0) {
      stripePayments.forEach((payment, index) => {
        console.log(`\n--- Pagamento ${index + 1} ---`);
        console.log('Status:', payment.status);
        console.log('Valor:', payment.amount_total);
        console.log('Período:', payment.billing_cycle_start, 'até', payment.billing_cycle_end);
        console.log('Data:', payment.created_at);
      });
    } else {
      console.log('❌ Nenhum pagamento Stripe encontrado');
    }
    
    // 5. Agendamentos reais
    const { data: appointments, error: appointmentsError } = await supabase
      .from('appointments')
      .select('*')
      .eq('professional_id', USER_ID)
      .gte('created_at', '2024-01-01')
      .order('created_at', { ascending: false });
    
    console.log('\n📅 AGENDAMENTOS:');
    if (appointments) {
      const realAppointments = appointments.filter(apt => 
        !apt.client_name?.toLowerCase().includes('test') &&
        !apt.client_email?.toLowerCase().includes('test') &&
        apt.client_name !== 'Cliente Teste'
      );
      
      console.log('Total de agendamentos:', appointments.length);
      console.log('Agendamentos reais:', realAppointments.length);
      console.log('Agendamentos de teste:', appointments.length - realAppointments.length);
    }    
    
// 6. Mensagens WhatsApp
    const { data: whatsappMessages, error: whatsappError } = await supabase
      .from('automation_logs')
      .select('*')
      .eq('professional_id', USER_ID)
      .eq('status', 'success')
      .gte('created_at', '2024-01-01')
      .order('created_at', { ascending: false });
    
    console.log('\n📱 MENSAGENS WHATSAPP:');
    if (whatsappMessages) {
      console.log('Total de mensagens enviadas:', whatsappMessages.length);
    }
    
    // 7. Serviços
    const { data: services, error: servicesError } = await supabase
      .from('services')
      .select('*')
      .eq('professional_id', USER_ID);
    
    console.log('\n🛠️ SERVIÇOS:');
    if (services) {
      console.log('Total de serviços:', services.length);
    }
    
    // 8. Clientes
    const { data: clients, error: clientsError } = await supabase
      .from('clients')
      .select('*')
      .eq('professional_id', USER_ID);
    
    console.log('\n👥 CLIENTES:');
    if (clients) {
      const realClients = clients.filter(client => 
        !client.name?.toLowerCase().includes('test') &&
        !client.email?.toLowerCase().includes('test') &&
        client.name !== 'Cliente Teste'
      );
      
      console.log('Total de clientes:', clients.length);
      console.log('Clientes reais:', realClients.length);
    }
    
    // 9. Análise de inconsistências
    console.log('\n🔍 ANÁLISE DE INCONSISTÊNCIAS:');
    
    if (subscriptionData && subscriptionData.length > 0 && planLimitsData && planLimitsData.length > 0) {
      const subscription = subscriptionData[0];
      const planLimit = planLimitsData[0];
      
      console.log('\n--- Comparação Subscription vs Plan Limits ---');
      console.log('Subscription período:', subscription.current_period_start, 'até', subscription.current_period_end);
      console.log('Plan Limits período:', planLimit.billing_cycle_start, 'até', planLimit.billing_cycle_end);
      
      if (subscription.billing_date !== planLimit.billing_cycle_end) {
        console.log('⚠️ INCONSISTÊNCIA: Data de cobrança não coincide!');
      }
    }
    
  } catch (error) {
    console.error('❌ Erro na análise:', error);
  }
}

analyzeUserMetrics();