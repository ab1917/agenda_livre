const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function fixMetricsConsistency() {
  console.log('🔧 Corrigindo inconsistência entre métricas...');

  try {
    const userId = '652ae3c8-7343-460b-9b3f-a5f6932942c7';
    const professionalId = 'cfa132bd-c693-44ab-9ea0-f9bcb715cdcd';

    // 1. Buscar dados atuais
    console.log('1️⃣ Verificando dados atuais...');
    
    // Total de agendamentos
    const { data: allAppointments, error: allError } = await supabase
      .from('appointments')
      .select('id, created_at, appointment_date')
      .eq('professional_id', professionalId);

    if (allError) {
      console.log('⚠️ Erro ao buscar todos os agendamentos:', allError.message);
      return;
    }

    console.log('📊 Total de agendamentos:', allAppointments?.length || 0);

    // 2. Buscar plan_limits atual
    const { data: planLimits, error: planError } = await supabase
      .rpc('get_user_plan_limits', { p_user_id: userId });

    if (planError) {
      console.log('⚠️ Erro ao buscar plan_limits:', planError.message);
      return;
    }

    console.log('📋 Plan limits atual:', {
      appointments_used: planLimits?.appointments_used || 0,
      appointments_limit: planLimits?.appointments_limit || 0,
      whatsapp_messages_used: planLimits?.whatsapp_messages_used || 0,
      whatsapp_messages_limit: planLimits?.whatsapp_messages_limit || 0
    });

    // 3. Calcular período do ciclo atual
    const { data: stripePayment, error: stripeError } = await supabase
      .from('stripe_payments')
      .select('*')
      .eq('user_id', userId)
      .order('payment_date', { ascending: false })
      .limit(1)
      .maybeSingle();

    let cycleStart;
    if (stripePayment) {
      cycleStart = new Date(stripePayment.payment_date);
      console.log('💳 Último pagamento Stripe:', stripePayment.payment_date);
    } else {
      // Fallback: usar data de criação do usuário
      cycleStart = new Date('2025-08-01'); // Aproximação
      console.log('📅 Usando data de fallback para ciclo');
    }

    // 4. Contar agendamentos do ciclo atual
    const cycleAppointments = allAppointments?.filter(apt => {
      const aptDate = new Date(apt.created_at);
      return aptDate >= cycleStart;
    }) || [];

    console.log('📊 Agendamentos no ciclo atual:', cycleAppointments.length);
    console.log('📅 Período do ciclo:', cycleStart.toISOString().split('T')[0], 'até hoje');

    // 5. Buscar mensagens WhatsApp do ciclo
    const { data: whatsappLogs, error: whatsappError } = await supabase
      .from('automation_logs')
      .select('id, created_at, event_type')
      .eq('professional_id', professionalId)
      .in('event_type', ['whatsapp_message_sent', 'confirmation', 'reminder'])
      .gte('created_at', cycleStart.toISOString());

    if (whatsappError) {
      console.log('⚠️ Erro ao buscar logs WhatsApp:', whatsappError.message);
    }

    console.log('📱 Mensagens WhatsApp no ciclo:', whatsappLogs?.length || 0);

    // 6. Atualizar plan_limits com dados corretos do ciclo
    console.log('6️⃣ Atualizando plan_limits...');
    const { error: updateError } = await supabase
      .from('plan_limits')
      .update({
        appointments_used: cycleAppointments.length,
        whatsapp_messages_used: whatsappLogs?.length || 0,
        updated_at: new Date().toISOString()
      })
      .eq('user_id', userId);

    if (updateError) {
      console.log('⚠️ Erro ao atualizar plan_limits:', updateError.message);
    } else {
      console.log('✅ Plan limits atualizado com dados do ciclo atual');
    }

    // 7. Verificar resultado
    const { data: updatedPlanLimits, error: verifyError } = await supabase
      .rpc('get_user_plan_limits', { p_user_id: userId });

    if (!verifyError) {
      console.log('\n🎉 Métricas sincronizadas!');
      console.log('📊 Dados finais:');
      console.log('  - Total de agendamentos (histórico):', allAppointments?.length || 0);
      console.log('  - Agendamentos no ciclo atual:', updatedPlanLimits?.appointments_used || 0);
      console.log('  - Limite de agendamentos:', updatedPlanLimits?.appointments_limit || 0);
      console.log('  - WhatsApp no ciclo atual:', updatedPlanLimits?.whatsapp_messages_used || 0);
      console.log('  - Limite WhatsApp:', updatedPlanLimits?.whatsapp_messages_limit || 0);
    }

    console.log('\n✅ Correção concluída!');
    console.log('🔄 Recarregue o dashboard para ver os dados sincronizados');

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

fixMetricsConsistency();