const { createClient } = require('@supabase/supabase-js');
const cron = require('node-cron');
const fetch = require('node-fetch');

// Configuração do Supabase
const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Credenciais do Supabase não encontradas para o Scheduler');
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Configurações
const N8N_BASE_URL = process.env.VITE_N8N_URL || 'https://n8n.ab7digital.com.br';

class ReminderScheduler {
  constructor() {
    this.isRunning = false;
    this.processedToday = new Set();
  }

  async start() {
    console.log('🚀 Iniciando agendador de lembretes (ReminderScheduler)...');
    console.log(`📡 N8N Base URL: ${N8N_BASE_URL}`);
    
    // Executar a cada 10 minutos para maior precisão
    cron.schedule('*/10 * * * *', async () => {
      if (!this.isRunning) {
        await this.processReminders();
      }
    });
    
    // Limpar cache diariamente
    this.resetDailyCache();
    
    // Executar imediatamente na inicialização
    this.processReminders();
    
    console.log('⏰ Agendador configurado para executar a cada 10 minutos');
  }

  async processReminders() {
    this.isRunning = true;
    const startTime = new Date();
    console.log(`\n🔍 [${startTime.toLocaleString('pt-BR')}] Processando lembretes...`);
    
    try {
      // 1. Buscar configurações ativas de todos os profissionais
      const configs = await this.getActiveConfigs();
      
      if (configs.length === 0) {
        console.log('ℹ️ Nenhuma configuração de lembrete ativa encontrada');
        this.isRunning = false;
        return;
      }

      console.log(`📋 ${configs.length} profissionais com lembretes ativos`);

      let totalSent = 0;
      let totalErrors = 0;

      // 2. Para cada configuração, buscar agendamentos que precisam de lembrete
      for (const config of configs) {
        const results = await this.processConfig(config);
        totalSent += results.sent;
        totalErrors += results.errors;
      }
      
      // 3. Relatório final
      const endTime = new Date();
      const duration = endTime - startTime;
      
      if (totalSent > 0 || totalErrors > 0) {
        console.log(`\n📊 Processamento concluído em ${duration}ms:`);
        console.log(`   ✅ Enviados: ${totalSent}`);
        console.log(`   ❌ Erros: ${totalErrors}`);
      } else {
        console.log(`ℹ️ Nenhum lembrete precisou ser enviado neste ciclo.`);
      }
      
    } catch (error) {
      console.error('❌ Erro durante processamento de lembretes:', error.message);
    } finally {
      this.isRunning = false;
    }
  }

  async getActiveConfigs() {
    // Buscar configurações da nova tabela reminder_settings
    const { data, error } = await supabase
      .from('reminder_settings')
      .select('*')
      .eq('is_active', true);
      
    if (error) {
      console.error('❌ Erro ao buscar configurações:', error.message);
      return [];
    }
    
    // Filtrar apenas quem tem WhatsApp habilitado
    return data.filter(config => 
      config.notification_channels && 
      config.notification_channels.includes('whatsapp')
    );
  }

  async processConfig(config) {
    let sent = 0;
    let errors = 0;
    let blocked = 0;

    // Verificar quiet hours - bloquear envios no período noturno
    const inQuietHours = await this.isInQuietHours(config);
    if (inQuietHours) {
      console.log(`🌙 Profissional ${config.professional_id} em quiet hours (${config.quiet_hours_start || '20:00:00'}-${config.quiet_hours_end || '06:00:00'}) - lembretes suspensos`);
      return { sent: 0, errors: 0, blocked: 0 };
    }

    const reminderTimes = config.reminder_times || [1440]; // Default 24h
    
    for (const minutesBefore of reminderTimes) {
      // Calcular intervalo de tempo alvo
      // Ex: Se minutesBefore = 60 (1h), queremos agendamentos daqui a 1h
      // Janela de tolerância: +/- 15 minutos para garantir que pegamos mesmo se o cron atrasar
      
      const now = new Date();
      const targetTime = new Date(now.getTime() + (minutesBefore * 60 * 1000));
      
      // Janela de busca: alvo - 15min até alvo + 15min
      const windowStart = new Date(targetTime.getTime() - (15 * 60 * 1000));
      const windowEnd = new Date(targetTime.getTime() + (15 * 60 * 1000));
      
      const startDate = windowStart.toISOString();
      const endDate = windowEnd.toISOString();
      
      // Buscar agendamentos nessa janela
      const { data: appointments, error } = await supabase
        .from('appointments')
        .select(`
          id,
          professional_id,
          client_name,
          client_phone,
          appointment_date,
          appointment_time,
          service_id,
          status,
          services (
            name,
            duration
          )
        `)
        .eq('professional_id', config.professional_id)
        .eq('status', 'confirmed')
        .not('client_phone', 'is', null)
        // Precisamos filtrar por data e hora combinadas, mas o banco separa
        // Vamos buscar um range maior de datas e filtrar em memória para simplificar
        .gte('appointment_date', windowStart.toISOString().split('T')[0])
        .lte('appointment_date', windowEnd.toISOString().split('T')[0]);
        
      if (error) {
        console.error(`Erro ao buscar agendamentos para prof ${config.professional_id}:`, error.message);
        continue;
      }
      
      if (!appointments || appointments.length === 0) continue;

      for (const appointment of appointments) {
        // Verificar horário exato
        const appointmentDateTime = new Date(`${appointment.appointment_date}T${appointment.appointment_time}`);
        
        // Se está dentro da janela
        if (appointmentDateTime >= windowStart && appointmentDateTime <= windowEnd) {
          // Chave única para evitar duplicidade: ID_Agendamento + Minutos_Antes + Data_Hoje
          const today = new Date().toISOString().split('T')[0];
          const uniqueKey = `${appointment.id}_${minutesBefore}_${today}`;
          
          if (this.processedToday.has(uniqueKey)) {
            continue; // Já processado
          }
          
          // Enviar lembrete
          const success = await this.sendReminderWebhook(appointment, config, minutesBefore);
          
          if (success) {
            sent++;
            this.processedToday.add(uniqueKey);
            // Logar envio no banco para histórico
            await this.logReminderSent(appointment, minutesBefore);
          } else {
            errors++;
          }
        }
      }
    }
    
    return { sent, errors };
  }

  async sendReminderWebhook(appointment, config, minutesBefore) {
    try {
      console.log(`📤 Enviando lembrete (${minutesBefore}min antes) para ${appointment.client_name}`);
      
      // Preparar payload do webhook
      const webhookPayload = {
        appointment_id: appointment.id,
        professional_id: appointment.professional_id,
        trigger_time: new Date().toISOString(),
        reminder_type: 'scheduled',
        minutes_before: minutesBefore,
        client_name: appointment.client_name,
        client_phone: appointment.client_phone,
        appointment_date: appointment.appointment_date,
        appointment_time: appointment.appointment_time,
        service_name: appointment.services?.name,
        service_duration: appointment.services?.duration,
        template: config.whatsapp_template
      };
      
      // Enviar webhook
      // Construir URL usando VITE_N8N_URL ou fallback
      const baseUrl = process.env.VITE_N8N_URL || 'https://n8n.ab7digital.com.br';
      const webhookUrl = `${baseUrl}/webhook/whatsapp/reminder`;
      
      const apiKey = process.env.VITE_N8N_API_KEY || 'ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd';

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': apiKey,
          'User-Agent': 'AgendaLivre-ReminderScheduler/2.0'
        },
        body: JSON.stringify(webhookPayload),
        timeout: 15000
      });
      
      if (response.ok) {
        return true;
      } else {
        const text = await response.text();
        console.error(`❌ Erro webhook (${response.status}): ${text}`);
        return false;
      }
      
    } catch (error) {
      console.error(`❌ Erro envio webhook: ${error.message}`);
      return false;
    }
  }

  async logReminderSent(appointment, minutesBefore) {
    try {
      // Podemos salvar numa tabela de logs ou atualizar o agendamento
      // Por enquanto, vamos apenas atualizar o campo reminder_sent no agendamento se for o lembrete principal (24h)
      if (minutesBefore >= 1400) { // ~24h
        await supabase
          .from('appointments')
          .update({ 
            reminder_sent: true,
            reminder_sent_at: new Date().toISOString() 
          })
          .eq('id', appointment.id);
      }
      
      // Também podemos criar um log na tabela automation_logs se existir
      await supabase.from('automation_logs').insert({
        instance_name: `reminder_${minutesBefore}min`,
        event_type: 'reminder_sent',
        event_data: {
          appointment_id: appointment.id,
          client_name: appointment.client_name,
          minutes_before: minutesBefore
        },
        status: 'success',
        created_at: new Date().toISOString()
      }).catch(() => {}); // Ignorar erro se tabela não existir
      
    } catch (error) {
      console.error('Erro ao logar envio:', error);
    }
  }

  // Limpar cache de processados a cada dia
  resetDailyCache() {
    cron.schedule('0 0 * * *', () => {
      console.log('🔄 Limpando cache diário de agendamentos processados');
      this.processedToday.clear();
    });
  }

  // Verifica se o horário atual está dentro do quiet hours configurado
  async isInQuietHours(config) {
    try {
      // Se quiet_hours_enabled for false, nunca bloquear
      if (config.quiet_hours_enabled === false) {
        return false;
      }

      const timezone = config.timezone || 'America/Sao_Paulo';
      const quietStart = config.quiet_hours_start || '20:00:00';
      const quietEnd = config.quiet_hours_end || '06:00:00';

      // Calcular hora atual no fuso configurado usando Intl.DateTimeFormat
      const now = new Date();
      const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      });
      const parts = formatter.formatToParts(now);
      const hour = parseInt(parts.find(p => p.type === 'hour')?.value || '0', 10);
      const minute = parseInt(parts.find(p => p.type === 'minute')?.value || '0', 10);
      const second = parseInt(parts.find(p => p.type === 'second')?.value || '0', 10);
      
      // Converter hora atual para minutos
      const currentMinutes = hour * 60 + minute;

      // Converter quiet hours para minutos
      const [startH, startM, startS] = quietStart.split(':').map(Number);
      const [endH, endM, endS] = quietEnd.split(':').map(Number);
      const startMinutes = startH * 60 + startM;
      const endMinutes = endH * 60 + endM;

      // Caso 1: cruza meia-noite (ex: 20:00 às 06:00)
      if (startMinutes > endMinutes) {
        return currentMinutes >= startMinutes || currentMinutes <= endMinutes;
      }
      // Caso 2: não cruza meia-noite (ex: 12:00 às 14:00)
      return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
    } catch (error) {
      console.error('Erro ao verificar quiet hours:', error.message);
      return false; // Em caso de erro, não bloquear
    }
  }
}

module.exports = { ReminderScheduler };
