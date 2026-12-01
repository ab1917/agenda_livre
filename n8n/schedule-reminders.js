/**
 * Script para Agendamento Automático de Lembretes
 * 
 * Este script deve ser executado periodicamente (ex: a cada hora) para:
 * 1. Buscar agendamentos que precisam de lembrete
 * 2. Calcular o momento correto para envio
 * 3. Agendar o envio via n8n
 */

const { createClient } = require('@supabase/supabase-js');
const axios = require('axios');

// Configurações
const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY;
const N8N_WEBHOOK_URL = process.env.N8N_REMINDER_WEBHOOK_URL;

// Inicializar Supabase
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/**
 * Função principal para agendar lembretes
 */
async function scheduleReminders() {
  try {
    console.log('🔄 Iniciando agendamento de lembretes...');
    
    // Buscar agendamentos que precisam de lembrete
    const { data: appointments, error } = await supabase
      .from('appointments')
      .select(`
        id,
        date,
        time,
        client_name,
        client_phone,
        service_name,
        professional_id,
        reminder_sent,
        status,
        professionals!inner (
          id,
          name,
          whatsapp_configs!inner (
            reminder_enabled,
            reminder_delay_hours,
            reminder_template
          )
        )
      `)
      .eq('status', 'scheduled')
      .eq('reminder_sent', false)
      .eq('professionals.whatsapp_configs.reminder_enabled', true)
      .gte('date', new Date().toISOString().split('T')[0]); // Apenas agendamentos futuros
    
    if (error) {
      throw new Error(`Erro ao buscar agendamentos: ${error.message}`);
    }
    
    if (!appointments || appointments.length === 0) {
      console.log('ℹ️ Nenhum agendamento encontrado para lembrete');
      return;
    }
    
    console.log(`📅 Encontrados ${appointments.length} agendamentos para processar`);
    
    // Processar cada agendamento
    for (const appointment of appointments) {
      await processAppointmentReminder(appointment);
    }
    
    console.log('✅ Agendamento de lembretes concluído');
    
  } catch (error) {
    console.error('❌ Erro no agendamento de lembretes:', error);
    throw error;
  }
}

/**
 * Processar lembrete para um agendamento específico
 */
async function processAppointmentReminder(appointment) {
  try {
    const config = appointment.professionals.whatsapp_configs;
    const delayHours = config.reminder_delay_hours || 24; // Padrão: 24 horas
    
    // Calcular momento do agendamento
    const appointmentDateTime = new Date(`${appointment.date}T${appointment.time}`);
    
    // Calcular momento para envio do lembrete
    const reminderDateTime = new Date(appointmentDateTime.getTime() - (delayHours * 60 * 60 * 1000));
    
    // Verificar se já passou do momento de envio
    const now = new Date();
    if (reminderDateTime <= now) {
      console.log(`⏰ Enviando lembrete imediato para agendamento ${appointment.id}`);
      await sendImmediateReminder(appointment);
    } else {
      console.log(`📅 Agendando lembrete para ${reminderDateTime.toISOString()} - Agendamento ${appointment.id}`);
      await scheduleDelayedReminder(appointment, reminderDateTime);
    }
    
  } catch (error) {
    console.error(`❌ Erro ao processar lembrete para agendamento ${appointment.id}:`, error);
  }
}

/**
 * Enviar lembrete imediatamente
 */
async function sendImmediateReminder(appointment) {
  try {
    const payload = {
      appointment_id: appointment.id,
      professional_id: appointment.professional_id,
      client_phone: appointment.client_phone,
      immediate: true
    };
    
    const response = await axios.post(N8N_WEBHOOK_URL, payload, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    if (response.status === 200) {
      console.log(`✅ Lembrete enviado com sucesso para agendamento ${appointment.id}`);
    } else {
      throw new Error(`Resposta inesperada do n8n: ${response.status}`);
    }
    
  } catch (error) {
    console.error(`❌ Erro ao enviar lembrete imediato:`, error);
    throw error;
  }
}

/**
 * Agendar lembrete para momento futuro
 */
async function scheduleDelayedReminder(appointment, reminderDateTime) {
  try {
    // Registrar na tabela automation_logs como agendado
    const { error } = await supabase
      .from('automation_logs')
      .insert({
        appointment_id: appointment.id,
        action_type: 'reminder',
        status: 'scheduled',
        scheduled_for: reminderDateTime.toISOString(),
        message_content: 'Lembrete agendado automaticamente',
        created_at: new Date().toISOString()
      });
    
    if (error) {
      throw new Error(`Erro ao registrar lembrete agendado: ${error.message}`);
    }
    
    console.log(`📝 Lembrete agendado registrado para ${reminderDateTime.toISOString()}`);
    
  } catch (error) {
    console.error(`❌ Erro ao agendar lembrete:`, error);
    throw error;
  }
}

/**
 * Verificar e enviar lembretes agendados que chegaram na hora
 */
async function checkScheduledReminders() {
  try {
    console.log('🔍 Verificando lembretes agendados...');
    
    const now = new Date();
    const { data: scheduledReminders, error } = await supabase
      .from('automation_logs')
      .select(`
        id,
        appointment_id,
        scheduled_for,
        appointments!inner (
          id,
          professional_id,
          client_phone,
          status
        )
      `)
      .eq('action_type', 'reminder')
      .eq('status', 'scheduled')
      .lte('scheduled_for', now.toISOString())
      .eq('appointments.status', 'scheduled');
    
    if (error) {
      throw new Error(`Erro ao buscar lembretes agendados: ${error.message}`);
    }
    
    if (!scheduledReminders || scheduledReminders.length === 0) {
      console.log('ℹ️ Nenhum lembrete agendado para envio agora');
      return;
    }
    
    console.log(`⏰ Encontrados ${scheduledReminders.length} lembretes para envio`);
    
    // Enviar cada lembrete
    for (const reminder of scheduledReminders) {
      await sendScheduledReminder(reminder);
    }
    
  } catch (error) {
    console.error('❌ Erro ao verificar lembretes agendados:', error);
  }
}

/**
 * Enviar lembrete agendado
 */
async function sendScheduledReminder(reminder) {
  try {
    const payload = {
      appointment_id: reminder.appointment_id,
      professional_id: reminder.appointments.professional_id,
      client_phone: reminder.appointments.client_phone,
      scheduled: true
    };
    
    const response = await axios.post(N8N_WEBHOOK_URL, payload, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    if (response.status === 200) {
      // Atualizar status do lembrete para enviado
      await supabase
        .from('automation_logs')
        .update({
          status: 'sent',
          sent_at: new Date().toISOString()
        })
        .eq('id', reminder.id);
      
      console.log(`✅ Lembrete agendado enviado para agendamento ${reminder.appointment_id}`);
    } else {
      throw new Error(`Resposta inesperada do n8n: ${response.status}`);
    }
    
  } catch (error) {
    console.error(`❌ Erro ao enviar lembrete agendado:`, error);
    
    // Marcar como falha
    await supabase
      .from('automation_logs')
      .update({
        status: 'failed',
        error_message: error.message
      })
      .eq('id', reminder.id);
  }
}

/**
 * Função principal que executa ambas as verificações
 */
async function main() {
  try {
    console.log('🚀 Iniciando processamento de lembretes...');
    
    // 1. Agendar novos lembretes
    await scheduleReminders();
    
    // 2. Verificar e enviar lembretes agendados
    await checkScheduledReminders();
    
    console.log('🎉 Processamento de lembretes concluído com sucesso');
    
  } catch (error) {
    console.error('💥 Erro no processamento de lembretes:', error);
    process.exit(1);
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  main();
}

module.exports = {
  scheduleReminders,
  checkScheduledReminders,
  main
};