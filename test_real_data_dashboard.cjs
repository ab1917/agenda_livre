#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

/**
 * Função para verificar se um agendamento é real
 */
function isRealAppointment(appointment) {
  const isTestName = appointment.client_name && (
    appointment.client_name.toLowerCase().includes('teste') ||
    appointment.client_name.toLowerCase().includes('test') ||
    appointment.client_name.toLowerCase().includes('cliente') ||
    appointment.client_name.match(/^cliente \d+/i) ||
    appointment.client_name === 'Jose das Coves'
  );

  const isValidPhone = appointment.client_phone && 
    appointment.client_phone.length >= 10 && 
    !appointment.client_phone.includes('123456789') &&
    !appointment.client_phone.includes('000000000');

  const appointmentDate = new Date(appointment.appointment_date);
  const now = new Date();
  const oneYearAgo = new Date();
  oneYearAgo.setFullYear(now.getFullYear() - 1);
  const oneYearFromNow = new Date();
  oneYearFromNow.setFullYear(now.getFullYear() + 1);

  const isReasonableDate = appointmentDate >= oneYearAgo && appointmentDate <= oneYearFromNow;

  return !isTestName && isValidPhone && isReasonableDate;
}

/**
 * Função para verificar se uma mensagem WhatsApp é real
 */
function isRealWhatsAppMessage(log) {
  const isWhatsAppEvent = log.event_type?.includes('CONFIRMATION_SENT') ||
    log.event_type?.includes('REMINDER_SENT') ||
    log.event_type?.includes('confirmation') ||
    log.event_type?.includes('whatsapp');

  if (!isWhatsAppEvent) return false;
  if (log.status !== 'success') return false;

  let eventData = {};
  try {
    eventData = typeof log.event_data === 'string' ? JSON.parse(log.event_data) : log.event_data || {};
  } catch (e) {
    return false;
  }

  const clientName = eventData.client_name;
  const clientPhone = eventData.phone;

  if (!clientName || !clientPhone) return false;

  const isTestName = clientName.toLowerCase().includes('teste') ||
    clientName.toLowerCase().includes('test') ||
    clientName.toLowerCase().includes('cliente') ||
    clientName.match(/^cliente \d+/i) ||
    clientName === 'Jose das Coves';

  const isValidPhone = clientPhone.length >= 10 && 
    !clientPhone.includes('123456789') &&
    !clientPhone.includes('000000000');

  return !isTestName && isValidPhone;
}

async function testRealDataDashboard() {
  console.log('🧪 Testando serviço de dados reais do dashboard...\n');

  try {
    // 1. Buscar um usuário de teste
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select('id, email')
      .limit(5);

    if (usersError) {
      console.error('❌ Erro ao buscar usuários:', usersError);
      return;
    }

    console.log('👥 Usuários disponíveis para teste:');
    users.forEach((user, index) => {
      console.log(`   ${index + 1}. ${user.email} (${user.id.substring(0, 8)}...)`);
    });

    // Usar o primeiro usuário para teste
    const testUser = users[0];
    console.log(`\n🎯 Testando com usuário: ${testUser.email}\n`);

    // 2. Buscar dados do profissional
    const { data: professional, error: profError } = await supabase
      .from('professionals')
      .select('id')
      .eq('user_id', testUser.id)
      .single();

    if (profError || !professional) {
      console.log('⚠️ Profissional não encontrado para este usuário');
      return;
    }

    console.log(`🔗 Professional ID: ${professional.id.substring(0, 8)}...`);

    // 3. Buscar plan_limits
    const { data: planLimits, error: planError } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', testUser.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (planError || !planLimits) {
      console.log('⚠️ Plan limits não encontrado para este usuário');
      return;
    }

    console.log('📊 Plan Limits encontrado:');
    console.log(`   - Agendamentos: ${planLimits.appointments_used}/${planLimits.appointments_limit}`);
    console.log(`   - WhatsApp: ${planLimits.whatsapp_messages_used}/${planLimits.whatsapp_messages_limit}`);
    console.log(`   - Período: ${planLimits.current_period_start} - ${planLimits.current_period_end}`);

    // 4. Buscar todos os agendamentos
    const { data: allAppointments, error: appointmentsError } = await supabase
      .from('appointments')
      .select('*')
      .eq('professional_id', professional.id)
      .order('created_at', { ascending: false });

    if (appointmentsError) {
      console.error('❌ Erro ao buscar agendamentos:', appointmentsError);
      return;
    }

    console.log(`\n📅 Agendamentos encontrados: ${allAppointments?.length || 0}`);

    // 5. Filtrar agendamentos reais
    const realAppointments = (allAppointments || []).filter(isRealAppointment);
    console.log(`✅ Agendamentos REAIS: ${realAppointments.length}`);
    console.log(`🧪 Agendamentos de TESTE filtrados: ${(allAppointments?.length || 0) - realAppointments.length}`);

    if (realAppointments.length > 0) {
      console.log('\n📋 Exemplos de agendamentos REAIS:');
      realAppointments.slice(0, 3).forEach((apt, index) => {
        console.log(`   ${index + 1}. ${apt.client_name} - ${apt.client_phone} - ${apt.appointment_date}`);
      });
    }

    // 6. Buscar logs de automação
    const { data: automationLogs, error: logsError } = await supabase
      .from('automation_logs')
      .select('*')
      .eq('professional_id', professional.id)
      .gte('created_at', planLimits.current_period_start)
      .lt('created_at', planLimits.current_period_end)
      .order('created_at', { ascending: false });

    if (logsError) {
      console.error('❌ Erro ao buscar logs:', logsError);
      return;
    }

    console.log(`\n📱 Logs de automação encontrados: ${automationLogs?.length || 0}`);

    // 7. Filtrar mensagens WhatsApp reais
    const realWhatsAppMessages = (automationLogs || []).filter(isRealWhatsAppMessage);
    console.log(`✅ Mensagens WhatsApp REAIS: ${realWhatsAppMessages.length}`);
    console.log(`🧪 Mensagens de TESTE filtradas: ${(automationLogs?.length || 0) - realWhatsAppMessages.length}`);

    if (realWhatsAppMessages.length > 0) {
      console.log('\n📋 Exemplos de mensagens WhatsApp REAIS:');
      realWhatsAppMessages.slice(0, 3).forEach((msg, index) => {
        let eventData = {};
        try {
          eventData = typeof msg.event_data === 'string' ? JSON.parse(msg.event_data) : msg.event_data || {};
        } catch (e) {
          // ignore
        }
        console.log(`   ${index + 1}. ${msg.event_type} - ${eventData.client_name} - ${eventData.phone}`);
      });
    }

    // 8. Calcular métricas do ciclo
    const cycleStart = new Date(planLimits.current_period_start);
    const cycleEnd = new Date(planLimits.current_period_end);
    const now = new Date();
    
    const totalDays = Math.ceil((cycleEnd - cycleStart) / (1000 * 60 * 60 * 24));
    const daysUsed = Math.max(0, Math.ceil((now - cycleStart) / (1000 * 60 * 60 * 24)));
    const daysRemaining = Math.max(0, Math.ceil((cycleEnd - now) / (1000 * 60 * 60 * 24)));
    const progressPercentage = totalDays > 0 ? Math.min(100, (daysUsed / totalDays) * 100) : 0;

    console.log('\n📊 MÉTRICAS DO CICLO:');
    console.log('═'.repeat(50));
    console.log(`📅 Período: ${cycleStart.toLocaleDateString()} - ${cycleEnd.toLocaleDateString()}`);
    console.log(`⏱️ Progresso: ${daysUsed}/${totalDays} dias (${progressPercentage.toFixed(1)}%)`);
    console.log(`⏳ Dias restantes: ${daysRemaining}`);

    // 9. Filtrar agendamentos do ciclo atual
    const cycleRealAppointments = realAppointments.filter(apt => {
      const aptDate = new Date(apt.created_at);
      return aptDate >= cycleStart && aptDate < cycleEnd;
    });

    console.log('\n📊 COMPARAÇÃO DADOS REAIS vs REGISTRADOS:');
    console.log('═'.repeat(50));
    console.log(`📅 Agendamentos no ciclo:`);
    console.log(`   - Reais: ${cycleRealAppointments.length}`);
    console.log(`   - Registrados: ${planLimits.appointments_used}`);
    console.log(`   - Diferença: ${planLimits.appointments_used - cycleRealAppointments.length}`);

    console.log(`📱 WhatsApp no ciclo:`);
    console.log(`   - Reais: ${realWhatsAppMessages.length}`);
    console.log(`   - Registrados: ${planLimits.whatsapp_messages_used}`);
    console.log(`   - Diferença: ${planLimits.whatsapp_messages_used - realWhatsAppMessages.length}`);

    // 10. Calcular qualidade dos dados
    const totalAppointments = allAppointments?.length || 0;
    const realAppointmentsCount = realAppointments.length;
    const testDataFiltered = totalAppointments - realAppointmentsCount;
    const realDataPercentage = totalAppointments > 0 ? (realAppointmentsCount / totalAppointments) * 100 : 0;

    console.log('\n📊 QUALIDADE DOS DADOS:');
    console.log('═'.repeat(50));
    console.log(`📊 Total de agendamentos: ${totalAppointments}`);
    console.log(`✅ Agendamentos reais: ${realAppointmentsCount}`);
    console.log(`🧪 Dados de teste filtrados: ${testDataFiltered}`);
    console.log(`📈 Porcentagem de dados reais: ${realDataPercentage.toFixed(1)}%`);

    const qualityScore = realDataPercentage >= 80 ? 'ALTA' : realDataPercentage >= 50 ? 'MÉDIA' : 'BAIXA';
    console.log(`🎯 Qualidade dos dados: ${qualityScore}`);

    console.log('\n✅ TESTE CONCLUÍDO COM SUCESSO!');
    console.log('\n💡 PRÓXIMOS PASSOS:');
    console.log('1. Integrar o RealDataDashboardService no dashboard');
    console.log('2. Substituir PlanLimitsCard por RealDataPlanLimitsCard');
    console.log('3. Atualizar página de subscription para usar dados reais');
    console.log('4. Testar interface do usuário');

  } catch (error) {
    console.error('❌ Erro durante o teste:', error);
  }
}

testRealDataDashboard();