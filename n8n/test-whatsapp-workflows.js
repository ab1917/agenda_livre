#!/usr/bin/env node

/**
 * Script de teste para os workflows WhatsApp
 * 
 * Este script testa os webhooks de confirmação e lembrete
 * para garantir que estão funcionando corretamente.
 */

const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');
const { createClient } = require('@supabase/supabase-js');

// Carregar variáveis do .env manualmente
const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const match = line.match(/^([^=]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      const value = match[2].trim().replace(/^['"]|['"]$/g, '');
      if (key && value) {
        process.env[key] = value;
      }
    }
  });
  console.log('🔍 Variáveis de ambiente carregadas do arquivo .env');
} else {
  console.log('⚠️  Arquivo .env não encontrado, usando variáveis do sistema');
}

// Usar as variáveis corretas baseadas no arquivo .env
const N8N_URL = process.env.N8N_WEBHOOK_URL || 'https://n8n.ab7digital.com.br';
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

console.log('🔧 Configurações carregadas:');
console.log('   N8N_URL:', N8N_URL);
console.log('   SUPABASE_URL:', SUPABASE_URL);
console.log('   SUPABASE_SERVICE_KEY:', SUPABASE_SERVICE_KEY ? '✓ Configurado' : '✗ Não configurado');

if (!N8N_URL || !SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Variáveis de ambiente não configuradas');
  console.error('Necessárias: N8N_WEBHOOK_URL, VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY');
  console.error('Verifique se o arquivo .env contém essas variáveis');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function createTestAppointment() {
  console.log('📅 Criando agendamento de teste...');

  try {
    // Buscar o profissional SafertyBr79 especificamente
    let { data: professionals } = await supabase
      .from('professionals')
      .select('id, name, user_id')
      .ilike('name', '%SafertyBr79%')
      .limit(1);

    let professional = null;

    if (!professionals || professionals.length === 0) {
      // Se não encontrar por nome, tentar buscar por user_id ou qualquer profissional
      console.log('⚠️  Profissional safetybr79 não encontrado por nome, buscando outros...');
      const { data: allProfessionals } = await supabase
        .from('professionals')
        .select('id, name, user_id')
        .limit(5);

      if (!allProfessionals || allProfessionals.length === 0) {
        throw new Error('Nenhum profissional encontrado no sistema');
      }

      console.log('📋 Profissionais disponíveis:');
      allProfessionals.forEach(prof => {
        console.log(`   - ID: ${prof.id}, Nome: ${prof.name}, User ID: ${prof.user_id}`);
      });

      // Usar o primeiro profissional disponível
      professional = allProfessionals[0];
      console.log(`✅ Usando profissional: ${professional.name} (ID: ${professional.id})`);
    } else {
      professional = professionals[0];
      console.log(`✅ Profissional safetybr79 encontrado (ID: ${professional.id})`);
    }

    if (!professional) {
      throw new Error('Nenhum profissional disponível');
    }

    // Buscar um serviço existente
    let { data: services } = await supabase
      .from('services')
      .select('id, name, price')
      .eq('professional_id', professional.id)
      .limit(1);

    let service = null;

    if (!services || services.length === 0) {
      console.log('⚠️  Nenhum serviço encontrado, criando serviço de teste...');

      // Criar um serviço de teste
      const testService = {
        professional_id: professional.id,
        name: 'Serviço Teste WhatsApp',
        description: 'Serviço criado para teste dos workflows WhatsApp',
        duration: 60,
        price: 100.00,
        is_active: true
      };

      const { data: newService, error: serviceError } = await supabase
        .from('services')
        .insert(testService)
        .select()
        .single();

      if (serviceError) {
        throw new Error(`Erro ao criar serviço de teste: ${serviceError.message}`);
      }

      service = newService;
      console.log(`✅ Serviço de teste criado (ID: ${service.id})`);
    } else {
      service = services[0];
      console.log(`✅ Serviço encontrado: ${service.name} (ID: ${service.id})`);
    }

    // Criar agendamento de teste
    const testAppointment = {
      professional_id: professional.id,
      service_id: service.id,
      client_name: 'Allan Cruz',
      client_email: 'teste@whatsapp.com',
      client_phone: '5579996117137',
      appointment_date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Amanhã
      appointment_time: '14:00',
      duration_minutes: 60,
      status: 'pending',
      total_price: 100.00,
      final_price: 100.00,
      confirmation_sent: false,
      reminder_sent: false
    };

    const { data: appointment, error } = await supabase
      .from('appointments')
      .insert(testAppointment)
      .select()
      .single();

    if (error) {
      throw error;
    }

    console.log('✅ Agendamento de teste criado:', appointment.id);
    return appointment;

  } catch (error) {
    console.error('❌ Erro ao criar agendamento de teste:', error.message);
    return null;
  }
}

async function testConfirmationWebhook(appointment) {
  console.log('\n📱 Testando webhook de confirmação...');

  try {
    const webhookUrl = `${N8N_URL}/webhook/whatsapp/confirmation`;

    const payload = {
      appointment_id: appointment.id,
      number: appointment.client_phone,
      client_phone: appointment.client_phone
    };

    console.log('📤 Enviando payload:', JSON.stringify(payload, null, 2));

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': process.env.N8N_API_KEY
      },
      body: JSON.stringify(payload)
    });

    const responseText = await response.text();

    if (response.ok) {
      console.log('✅ Webhook de confirmação executado com sucesso');
      console.log('📄 Resposta:', responseText);
      return true;
    } else {
      console.error('❌ Erro no webhook de confirmação:', response.status, responseText);
      return false;
    }

  } catch (error) {
    console.error('❌ Erro ao testar webhook de confirmação:', error.message);
    return false;
  }
}

async function testReminderWebhook(appointment) {
  console.log('\n⏰ Testando webhook de lembrete...');

  try {
    const webhookUrl = `${N8N_URL}/webhook/whatsapp/reminder`;

    const payload = {
      appointment_id: appointment.id,
      professional_id: appointment.professional_id,
      client_phone: appointment.client_phone,
      client_name: appointment.client_name,
      appointment_date: appointment.appointment_date,
      appointment_time: appointment.appointment_time
    };

    console.log('📤 Enviando payload:', JSON.stringify(payload, null, 2));

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': process.env.N8N_API_KEY
      },
      body: JSON.stringify(payload)
    });

    const responseText = await response.text();

    if (response.ok) {
      console.log('✅ Webhook de lembrete executado com sucesso');
      console.log('📄 Resposta:', responseText);
      return true;
    } else {
      console.error('❌ Erro no webhook de lembrete:', response.status, responseText);
      return false;
    }

  } catch (error) {
    console.error('❌ Erro ao testar webhook de lembrete:', error.message);
    return false;
  }
}

async function checkAutomationLogs(appointmentId) {
  console.log('\n📋 Verificando logs de automação...');

  try {
    const { data: logs, error } = await supabase
      .from('automation_logs')
      .select('*')
      .contains('event_data', { appointment_id: appointmentId })
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    if (logs && logs.length > 0) {
      console.log(`✅ Encontrados ${logs.length} logs de automação:`);
      logs.forEach((log, index) => {
        console.log(`   ${index + 1}. ${log.event_type} - ${log.status} - ${log.created_at}`);
      });
    } else {
      console.log('⚠️  Nenhum log de automação encontrado');
    }

    return logs;

  } catch (error) {
    console.error('❌ Erro ao verificar logs:', error.message);
    return [];
  }
}

async function checkAppointmentUpdates(appointmentId) {
  console.log('\n🔄 Verificando atualizações no agendamento...');

  try {
    const { data: appointment, error } = await supabase
      .from('appointments')
      .select('confirmation_sent, confirmation_sent_at, reminder_sent, reminder_sent_at, status')
      .eq('id', appointmentId)
      .single();

    if (error) {
      throw error;
    }

    console.log('📊 Status do agendamento:');
    console.log(`   Confirmação enviada: ${appointment.confirmation_sent ? '✅' : '❌'}`);
    console.log(`   Data confirmação: ${appointment.confirmation_sent_at || 'N/A'}`);
    console.log(`   Lembrete enviado: ${appointment.reminder_sent ? '✅' : '❌'}`);
    console.log(`   Data lembrete: ${appointment.reminder_sent_at || 'N/A'}`);
    console.log(`   Status: ${appointment.status}`);

    return appointment;

  } catch (error) {
    console.error('❌ Erro ao verificar agendamento:', error.message);
    return null;
  }
}

async function cleanupTestData(appointmentId) {
  console.log('\n🧹 Limpando dados de teste...');

  try {
    // Remover logs de automação
    await supabase
      .from('automation_logs')
      .delete()
      .contains('event_data', { appointment_id: appointmentId });

    // Remover agendamento de teste
    await supabase
      .from('appointments')
      .delete()
      .eq('id', appointmentId);

    console.log('✅ Dados de teste removidos');

  } catch (error) {
    console.error('❌ Erro ao limpar dados de teste:', error.message);
  }
}

async function main() {
  console.log('🧪 Iniciando testes dos workflows WhatsApp...');
  console.log(`🔗 N8N URL: ${N8N_URL}`);
  console.log(`🗄️  Supabase URL: ${SUPABASE_URL}`);

  // Criar agendamento de teste
  const appointment = await createTestAppointment();
  if (!appointment) {
    console.error('❌ Não foi possível criar agendamento de teste');
    process.exit(1);
  }

  let confirmationSuccess = false;
  let reminderSuccess = false;

  try {
    // Testar webhook de confirmação
    confirmationSuccess = await testConfirmationWebhook(appointment);

    // Aguardar um pouco antes do próximo teste
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Testar webhook de lembrete
    reminderSuccess = await testReminderWebhook(appointment);

    // Aguardar processamento
    await new Promise(resolve => setTimeout(resolve, 5000));

    // Verificar logs e atualizações
    await checkAutomationLogs(appointment.id);
    await checkAppointmentUpdates(appointment.id);

  } finally {
    // Limpar dados de teste
    await cleanupTestData(appointment.id);
  }

  // Resumo dos testes
  console.log('\n📊 Resumo dos Testes:');
  console.log(`   Webhook Confirmação: ${confirmationSuccess ? '✅ PASSOU' : '❌ FALHOU'}`);
  console.log(`   Webhook Lembrete: ${reminderSuccess ? '✅ PASSOU' : '❌ FALHOU'}`);

  if (confirmationSuccess && reminderSuccess) {
    console.log('\n🎉 Todos os testes passaram! Os workflows estão funcionando corretamente.');
    process.exit(0);
  } else {
    console.log('\n❌ Alguns testes falharam. Verifique a configuração dos workflows.');
    process.exit(1);
  }
}

// Executar testes
main().catch(error => {
  console.error('💥 Erro fatal nos testes:', error);
  process.exit(1);
});