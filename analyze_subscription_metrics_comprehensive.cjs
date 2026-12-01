const { createClient } = require('@supabase/supabase-js');

require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function analyzeCurrentData() {
  console.log('🔍 Analisando dados atuais de subscription e métricas...\n');
  
  try {
    // 1. Listar todos os usuários para encontrar o correto
    const { data: allUsers } = await supabase
      .from('profiles')
      .select('*')
      .limit(10);
      
    console.log('👥 Usuários encontrados:', allUsers?.length || 0);
    allUsers?.forEach(user => {
      console.log(`- ${user.full_name || 'Sem nome'} (${user.email || 'Sem email'}) - ID: ${user.id}`);
    });
    
    // Procurar por Abraão especificamente
    const { data: users } = await supabase
      .from('profiles')
      .select('*')
      .or('email.ilike.%abraao%,full_name.ilike.%abraao%');
      
    if (!users || users.length === 0) {
      console.log('❌ Usuário Abraão Silva não encontrado');
      return;
    }
    
    const user = users[0];
    console.log('👤 Usuário encontrado:', user.full_name, '- ID:', user.id);
    
    // 2. Verificar subscription
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .single();
      
    console.log('\n📋 Dados da Subscription:');
    console.log('Status:', subscription?.status);
    console.log('Plan ID:', subscription?.plan_id);
    console.log('Current Period Start:', subscription?.current_period_start);
    console.log('Current Period End:', subscription?.current_period_end);
    
    // 3. Verificar plan_limits (ciclo atual)
    const { data: planLimits } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(5);
      
    console.log('\n📊 Plan Limits (últimos 5):');
    planLimits?.forEach((limit, index) => {
      console.log(`${index + 1}. Período: ${limit.current_period_start} até ${limit.current_period_end}`);
      console.log(`   Agendamentos: ${limit.appointments_used}/${limit.appointments_limit}`);
      console.log(`   WhatsApp: ${limit.whatsapp_messages_used}/${limit.whatsapp_messages_limit}`);
      console.log(`   Criado em: ${limit.created_at}`);
      console.log('');
    });
    
    // 4. Verificar appointments reais
    const { data: appointments } = await supabase
      .from('appointments')
      .select('*')
      .eq('professional_id', user.id)
      .gte('created_at', '2025-07-15')
      .lte('created_at', '2025-08-15');
      
    console.log(`\n📅 Agendamentos reais no período atual: ${appointments?.length || 0}`);
    
    if (appointments && appointments.length > 0) {
      console.log('Detalhes dos agendamentos:');
      appointments.forEach((apt, index) => {
        console.log(`${index + 1}. ${apt.created_at} - Status: ${apt.status}`);
      });
    }
    
    // 5. Verificar mensagens WhatsApp
    const { data: whatsappLogs } = await supabase
      .from('whatsapp_logs')
      .select('*')
      .eq('user_id', user.id)
      .gte('created_at', '2025-07-15')
      .lte('created_at', '2025-08-15');
      
    console.log(`\n📱 Mensagens WhatsApp no período atual: ${whatsappLogs?.length || 0}`);
    
    // 6. Verificar dados do plano
    const { data: plan } = await supabase
      .from('plans')
      .select('*')
      .eq('id', subscription?.plan_id)
      .single();
      
    console.log('\n💰 Dados do Plano:');
    console.log('Nome:', plan?.name);
    console.log('Preço:', plan?.price);
    console.log('Limite Agendamentos:', plan?.appointments_limit);
    console.log('Limite WhatsApp:', plan?.whatsapp_limit);
    
    // 7. Calcular próxima data de cobrança
    const currentPeriodEnd = new Date(subscription?.current_period_end || planLimits?.[0]?.current_period_end);
    const nextBillingDate = new Date(currentPeriodEnd);
    nextBillingDate.setDate(nextBillingDate.getDate() + 1);
    
    console.log('\n📅 Datas Importantes:');
    console.log('Fim do período atual:', currentPeriodEnd.toLocaleDateString('pt-BR'));
    console.log('Próxima cobrança:', nextBillingDate.toLocaleDateString('pt-BR'));
    
    const today = new Date();
    const daysRemaining = Math.ceil((currentPeriodEnd - today) / (1000 * 60 * 60 * 24));
    console.log('Dias restantes no ciclo:', daysRemaining);
    
    // 8. Verificar inconsistências
    console.log('\n🔍 Verificando Inconsistências:');
    
    const currentCycle = planLimits?.[0];
    if (currentCycle) {
      const realAppointments = appointments?.length || 0;
      const recordedAppointments = currentCycle.appointments_used || 0;
      
      if (realAppointments !== recordedAppointments) {
        console.log(`❌ INCONSISTÊNCIA: Agendamentos reais (${realAppointments}) ≠ Registrados (${recordedAppointments})`);
      } else {
        console.log(`✅ Agendamentos consistentes: ${realAppointments}`);
      }
      
      const realWhatsApp = whatsappLogs?.length || 0;
      const recordedWhatsApp = currentCycle.whatsapp_messages_used || 0;
      
      if (realWhatsApp !== recordedWhatsApp) {
        console.log(`❌ INCONSISTÊNCIA: WhatsApp reais (${realWhatsApp}) ≠ Registrados (${recordedWhatsApp})`);
      } else {
        console.log(`✅ WhatsApp consistente: ${realWhatsApp}`);
      }
    }
    
    return {
      user,
      subscription,
      planLimits,
      appointments,
      whatsappLogs,
      plan,
      inconsistencies: {
        appointments: (appointments?.length || 0) !== (planLimits?.[0]?.appointments_used || 0),
        whatsapp: (whatsappLogs?.length || 0) !== (planLimits?.[0]?.whatsapp_messages_used || 0)
      }
    };
    
  } catch (error) {
    console.error('❌ Erro na análise:', error);
  }
}

analyzeCurrentData().then(result => {
  if (result?.inconsistencies?.appointments || result?.inconsistencies?.whatsapp) {
    console.log('\n🚨 AÇÃO NECESSÁRIA: Inconsistências detectadas que precisam ser corrigidas!');
  } else {
    console.log('\n✅ Dados consistentes - verificar se as datas estão corretas');
  }
}).catch(console.error);