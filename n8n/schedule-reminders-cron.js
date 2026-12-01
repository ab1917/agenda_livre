#!/usr/bin/env node

/**
 * Script para agendar lembretes automáticos do WhatsApp
 * 
 * Este script deve ser executado via cron job para verificar agendamentos
 * que precisam de lembretes e enviá-los no horário configurado pelo profissional.
 * 
 * Configuração do cron (executar a cada 30 minutos):
 * */30 * * * * /usr/bin/node /path/to/schedule-reminders-cron.js
 */

const { createClient } = require('@supabase/supabase-js');
const fetch = require('node-fetch');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const n8nWebhookUrl = process.env.VITE_N8N_URL;

if (!supabaseUrl || !supabaseServiceKey || !n8nWebhookUrl) {
  console.error('❌ Variáveis de ambiente não configuradas');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function findAppointmentsForReminder() {
  console.log('🔍 Buscando agendamentos que precisam de lembrete...');
  
  try {
    // Buscar agendamentos que:
    // 1. Não foram cancelados
    // 2. Não tiveram lembrete enviado ainda
    // 3. Têm confirmação enviada (para não duplicar mensagens)
    // 4. São no futuro
    const { data: appointments, error } = await supabase
      .from('appointments')
      .select(`
        id,
        professional_id,
        client_name,
        client_phone,
        appointment_date,
        appointment_time,
        reminder_sent,
        confirmation_sent,
        status
      `)
      .eq('status', 'scheduled')
      .eq('reminder_sent', false)
      .eq('confirmation_sent', true)
      .gte('appointment_date', new Date().toISOString().split('T')[0]);

    if (error) {
      throw error;
    }

    console.log(`📋 Encontrados ${appointments?.length || 0} agendamentos para análise`);
    return appointments || [];

  } catch (error) {
    console.error('❌ Erro ao buscar agendamentos:', error.message);
    return [];
  }
}

async function getWhatsAppConfig(professionalId) {
  try {
    const { data: config, error } = await supabase
      .from('whatsapp_configs')
      .select('reminder_enabled, reminder_delay_hours, is_active')
      .eq('professional_id', professionalId)
      .single();

    if (error || !config) {
      return null;
    }

    return config;
  } catch (error) {
    console.error(`❌ Erro ao buscar config WhatsApp para ${professionalId}:`, error.message);
    return null;
  }
}

async function checkWhatsAppConnection(professionalId) {
  try {
    const { data: connection, error } = await supabase
      .from('whatsapp_connection')
      .select('status, instance_name')
      .eq('professional_id', professionalId)
      .eq('status', 'connected')
      .single();

    if (error || !connection) {
      return false;
    }

    return true;
  } catch (error) {
    console.error(`❌ Erro ao verificar conexão WhatsApp para ${professionalId}:`, error.message);
    return false;
  }
}

async function shouldSendReminder(appointment, config) {
  const now = new Date();
  const appointmentDateTime = new Date(appointment.appointment_date + 'T' + appointment.appointment_time);
  
  // Calcular quando o lembrete deve ser enviado
  const reminderDelayHours = config.reminder_delay_hours || 24;
  const reminderDateTime = new Date(appointmentDateTime.getTime() - (reminderDelayHours * 60 * 60 * 1000));
  
  // Verificar se é hora de enviar o lembrete (com margem de 30 minutos)
  const timeDifference = Math.abs(now.getTime() - reminderDateTime.getTime());
  const thirtyMinutesInMs = 30 * 60 * 1000;
  
  const shouldSend = timeDifference <= thirtyMinutesInMs && now >= reminderDateTime;
  
  if (shouldSend) {
    console.log(`⏰ Hora de enviar lembrete para ${appointment.client_name}`);
    console.log(`   Agendamento: ${appointment.appointment_date} ${appointment.appointment_time}`);
    console.log(`   Lembrete programado para: ${reminderDateTime.toISOString()}`);
    console.log(`   Diferença: ${Math.round(timeDifference / 1000 / 60)} minutos`);
  }
  
  return shouldSend;
}

async function sendReminderWebhook(appointment) {
  try {
    console.log(`📱 Enviando lembrete para ${appointment.client_name}...`);
    
    const webhookUrl = `${n8nWebhookUrl}/webhook/whatsapp/reminder`;
    
    const payload = {
      appointment_id: appointment.id,
      professional_id: appointment.professional_id,
      client_phone: appointment.client_phone,
      client_name: appointment.client_name,
      appointment_date: appointment.appointment_date,
      appointment_time: appointment.appointment_time
    };
    
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    
    if (response.ok) {
      const result = await response.json();
      console.log(`✅ Lembrete enviado com sucesso para ${appointment.client_name}`);
      return { success: true, result };
    } else {
      const errorText = await response.text();
      console.error(`❌ Erro ao enviar lembrete para ${appointment.client_name}:`, errorText);
      return { success: false, error: errorText };
    }
    
  } catch (error) {
    console.error(`❌ Erro na requisição do lembrete para ${appointment.client_name}:`, error.message);
    return { success: false, error: error.message };
  }
}

async function logReminderAttempt(appointment, success, error = null) {
  try {
    await supabase
      .from('automation_logs')
      .insert({
        professional_id: appointment.professional_id,
        instance_name: 'cron-scheduler',
        event_type: 'reminder_scheduled',
        status: success ? 'sent' : 'failed',
        event_data: {
          appointment_id: appointment.id,
          client_name: appointment.client_name,
          client_phone: appointment.client_phone,
          appointment_date: appointment.appointment_date,
          appointment_time: appointment.appointment_time
        },
        metadata: {
          scheduled_by: 'cron-job',
          error: error
        },
        error_message: error,
        processed_at: new Date().toISOString()
      });
  } catch (logError) {
    console.error('❌ Erro ao registrar log:', logError.message);
  }
}

async function main() {
  console.log('🚀 Iniciando verificação de lembretes automáticos...');
  console.log(`⏰ Horário atual: ${new Date().toISOString()}`);
  
  const appointments = await findAppointmentsForReminder();
  
  if (appointments.length === 0) {
    console.log('✅ Nenhum agendamento precisa de lembrete no momento');
    return;
  }
  
  let remindersProcessed = 0;
  let remindersSent = 0;
  let remindersSkipped = 0;
  
  for (const appointment of appointments) {
    try {
      console.log(`\n📋 Processando agendamento: ${appointment.client_name} - ${appointment.appointment_date} ${appointment.appointment_time}`);
      
      // Verificar configuração do WhatsApp do profissional
      const config = await getWhatsAppConfig(appointment.professional_id);
      
      if (!config || !config.is_active || !config.reminder_enabled) {
        console.log(`⚠️  Lembretes não habilitados para este profissional`);
        remindersSkipped++;
        continue;
      }
      
      // Verificar se WhatsApp está conectado
      const isConnected = await checkWhatsAppConnection(appointment.professional_id);
      
      if (!isConnected) {
        console.log(`⚠️  WhatsApp não está conectado para este profissional`);
        remindersSkipped++;
        continue;
      }
      
      // Verificar se é hora de enviar o lembrete
      const shouldSend = await shouldSendReminder(appointment, config);
      
      if (!shouldSend) {
        console.log(`⏳ Ainda não é hora de enviar o lembrete`);
        remindersSkipped++;
        continue;
      }
      
      // Enviar lembrete
      const result = await sendReminderWebhook(appointment);
      
      // Registrar tentativa no log
      await logReminderAttempt(appointment, result.success, result.error);
      
      if (result.success) {
        remindersSent++;
      }
      
      remindersProcessed++;
      
      // Aguardar um pouco entre envios para não sobrecarregar
      await new Promise(resolve => setTimeout(resolve, 2000));
      
    } catch (error) {
      console.error(`❌ Erro ao processar agendamento ${appointment.id}:`, error.message);
      await logReminderAttempt(appointment, false, error.message);
    }
  }
  
  console.log('\n📊 Resumo da execução:');
  console.log(`   📋 Agendamentos analisados: ${appointments.length}`);
  console.log(`   ⚡ Lembretes processados: ${remindersProcessed}`);
  console.log(`   ✅ Lembretes enviados: ${remindersSent}`);
  console.log(`   ⏭️  Lembretes pulados: ${remindersSkipped}`);
  console.log(`   ❌ Erros: ${remindersProcessed - remindersSent}`);
  
  console.log('\n✅ Verificação de lembretes concluída');
}

// Executar o script
main().catch(error => {
  console.error('💥 Erro fatal no script:', error);
  process.exit(1);
});