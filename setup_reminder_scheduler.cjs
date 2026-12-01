const { createClient } = require('@supabase/supabase-js');
const cron = require('node-cron');
const fetch = require('node-fetch');

// Configuração do Supabase
const supabaseUrl = 'https://oujlbmfqsgwsxddgualz.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTczNzk5NzE0NSwiZXhwIjoyMDUzNTczMTQ1fQ.Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8';

const supabase = createClient(supabaseUrl, supabaseKey);

// Configurações
const N8N_WEBHOOK_URL = process.env.N8N_WEBHOOK_URL || 'http://localhost:5678/webhook/whatsapp-reminder';
const DEFAULT_REMINDER_HOURS = 24; // Enviar lembrete 24 horas antes

class ReminderScheduler {
  constructor() {
    this.isRunning = false;
    this.processedToday = new Set();
  }

  async start() {
    console.log('🚀 Iniciando agendador de lembretes...');
    console.log(`📡 Webhook URL: ${N8N_WEBHOOK_URL}`);
    
    // Executar a cada 30 minutos
    cron.schedule('*/30 * * * *', async () => {
      if (!this.isRunning) {
        await this.processReminders();
      }
    });
    
    // Executar imediatamente na inicialização
    await this.processReminders();
    
    console.log('⏰ Agendador configurado para executar a cada 30 minutos');
    console.log('🔄 Pressione Ctrl+C para parar');
  }

  async processReminders() {
    this.isRunning = true;
    const startTime = new Date();
    console.log(`\n🔍 [${startTime.toLocaleString('pt-BR')}] Processando lembretes...`);
    
    try {
      // 1. Buscar agendamentos que precisam de lembrete
      const appointments = await this.getAppointmentsForReminder();
      
      if (appointments.length === 0) {
        console.log('ℹ️ Nenhum agendamento encontrado para envio de lembrete');
        return;
      }
      
      console.log(`📋 ${appointments.length} agendamento(s) encontrado(s) para lembrete`);
      
      // 2. Processar cada agendamento
      let successCount = 0;
      let errorCount = 0;
      
      for (const appointment of appointments) {
        try {
          const success = await this.sendReminderWebhook(appointment);
          if (success) {
            successCount++;
            // Marcar como processado hoje para evitar duplicatas
            this.processedToday.add(appointment.id);
          } else {
            errorCount++;
          }
          
          // Aguardar 2 segundos entre envios para não sobrecarregar
          await this.sleep(2000);
        } catch (error) {
          console.error(`❌ Erro ao processar agendamento ${appointment.id}:`, error.message);
          errorCount++;
        }
      }
      
      // 3. Relatório final
      const endTime = new Date();
      const duration = endTime - startTime;
      
      console.log(`\n📊 Processamento concluído em ${duration}ms:`);
      console.log(`   ✅ Sucessos: ${successCount}`);
      console.log(`   ❌ Erros: ${errorCount}`);
      console.log(`   📱 Total processado: ${successCount + errorCount}`);
      
    } catch (error) {
      console.error('❌ Erro durante processamento de lembretes:', error.message);
    } finally {
      this.isRunning = false;
    }
  }

  async getAppointmentsForReminder() {
    try {
      // Calcular o horário de corte (agendamentos nas próximas 24-25 horas)
      const now = new Date();
      const reminderStart = new Date(now.getTime() + (DEFAULT_REMINDER_HOURS * 60 * 60 * 1000));
      const reminderEnd = new Date(now.getTime() + ((DEFAULT_REMINDER_HOURS + 1) * 60 * 60 * 1000));
      
      const startDate = reminderStart.toISOString().split('T')[0];
      const endDate = reminderEnd.toISOString().split('T')[0];
      const startTime = reminderStart.toTimeString().split(' ')[0];
      const endTime = reminderEnd.toTimeString().split(' ')[0];
      
      console.log(`🕐 Buscando agendamentos entre ${startDate} ${startTime} e ${endDate} ${endTime}`);
      
      // Buscar agendamentos que precisam de lembrete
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
          reminder_sent,
          reminder_sent_at,
          created_at
        `)
        .eq('status', 'confirmed')
        .eq('reminder_sent', false)
        .not('client_phone', 'is', null)
        .gte('appointment_date', startDate)
        .lte('appointment_date', endDate)
        .order('appointment_date', { ascending: true })
        .order('appointment_time', { ascending: true });
      
      if (error) {
        throw new Error(`Erro ao buscar agendamentos: ${error.message}`);
      }
      
      // Filtrar por horário específico e remover já processados hoje
      const filteredAppointments = appointments.filter(appointment => {
        // Verificar se já foi processado hoje
        if (this.processedToday.has(appointment.id)) {
          return false;
        }
        
        // Verificar se está no intervalo de horário correto
        const appointmentDateTime = new Date(`${appointment.appointment_date}T${appointment.appointment_time}`);
        return appointmentDateTime >= reminderStart && appointmentDateTime <= reminderEnd;
      });
      
      return filteredAppointments;
      
    } catch (error) {
      console.error('❌ Erro ao buscar agendamentos:', error.message);
      return [];
    }
  }

  async sendReminderWebhook(appointment) {
    try {
      console.log(`📤 Enviando lembrete para agendamento ${appointment.id} (${appointment.client_name})`);
      
      // Verificar se o profissional tem lembrete habilitado
      const { data: config, error: configError } = await supabase
        .from('whatsapp_configs')
        .select('reminder_enabled, reminder_delay_hours')
        .eq('professional_id', appointment.professional_id)
        .single();
      
      if (configError || !config || !config.reminder_enabled) {
        console.log(`⚠️ Lembrete não habilitado para profissional ${appointment.professional_id}`);
        return false;
      }
      
      // Preparar payload do webhook
      const webhookPayload = {
        appointment_id: appointment.id,
        professional_id: appointment.professional_id,
        trigger_time: new Date().toISOString(),
        reminder_type: 'scheduled',
        client_name: appointment.client_name,
        client_phone: appointment.client_phone,
        appointment_date: appointment.appointment_date,
        appointment_time: appointment.appointment_time,
        delay_hours: config.reminder_delay_hours || DEFAULT_REMINDER_HOURS
      };
      
      // Enviar webhook
      const response = await fetch(N8N_WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'AgendaLivre-ReminderScheduler/1.0'
        },
        body: JSON.stringify(webhookPayload),
        timeout: 30000
      });
      
      if (response.ok) {
        const responseText = await response.text();
        console.log(`✅ Webhook enviado com sucesso para ${appointment.client_name}`);
        
        try {
          const responseJson = JSON.parse(responseText);
          if (responseJson.success) {
            console.log(`🎉 Lembrete processado com sucesso pelo n8n`);
          } else {
            console.log(`⚠️ Workflow executado mas com problemas: ${responseJson.message}`);
          }
        } catch (parseError) {
          // Resposta não é JSON, mas webhook foi aceito
        }
        
        return true;
      } else {
        const errorText = await response.text();
        console.error(`❌ Erro no webhook (${response.status}): ${errorText}`);
        return false;
      }
      
    } catch (error) {
      if (error.code === 'ECONNREFUSED') {
        console.error('❌ Não foi possível conectar ao n8n. Verifique se o serviço está rodando.');
      } else {
        console.error(`❌ Erro ao enviar webhook: ${error.message}`);
      }
      return false;
    }
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Limpar cache de processados a cada dia
  resetDailyCache() {
    cron.schedule('0 0 * * *', () => {
      console.log('🔄 Limpando cache diário de agendamentos processados');
      this.processedToday.clear();
    });
  }
}

// Função para testar o agendador
async function testScheduler() {
  console.log('🧪 Modo de teste - executando uma vez...');
  
  const scheduler = new ReminderScheduler();
  await scheduler.processReminders();
  
  console.log('✅ Teste concluído');
  process.exit(0);
}

// Função principal
async function main() {
  const args = process.argv.slice(2);
  
  if (args.includes('--test')) {
    await testScheduler();
    return;
  }
  
  const scheduler = new ReminderScheduler();
  scheduler.resetDailyCache();
  
  // Capturar sinais de interrupção
  process.on('SIGINT', () => {
    console.log('\n🛑 Parando agendador de lembretes...');
    process.exit(0);
  });
  
  process.on('SIGTERM', () => {
    console.log('\n🛑 Parando agendador de lembretes...');
    process.exit(0);
  });
  
  await scheduler.start();
  
  // Manter o processo rodando
  setInterval(() => {
    // Heartbeat a cada 5 minutos
    console.log(`💓 [${new Date().toLocaleString('pt-BR')}] Agendador ativo`);
  }, 5 * 60 * 1000);
}

// Verificar se está sendo executado diretamente
if (require.main === module) {
  main().catch(error => {
    console.error('❌ Erro fatal:', error.message);
    process.exit(1);
  });
}

module.exports = { ReminderScheduler };