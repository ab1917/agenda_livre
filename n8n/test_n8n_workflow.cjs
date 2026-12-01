#!/usr/bin/env node

/**
 * Script para testar o workflow de lembretes WhatsApp do n8n
 * Este script testa especificamente o webhook whatsapp-reminder
 */

const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');
const { createClient } = require('@supabase/supabase-js');

// Carregar variáveis do .env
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
}

// Configurações
const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const N8N_BASE_URL = process.env.N8N_WEBHOOK_URL || 'http://localhost:5678';
// Extract base URL without /webhook/ path if present
const N8N_WEBHOOK_URL = N8N_BASE_URL.replace(/\/webhook\/?$/, '');

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Variáveis de ambiente do Supabase não configuradas');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

console.log('🔧 Configurações:');
console.log('   SUPABASE_URL:', SUPABASE_URL);
console.log('   N8N_WEBHOOK_URL:', N8N_WEBHOOK_URL);
console.log('   SUPABASE_SERVICE_KEY:', SUPABASE_SERVICE_KEY ? '✓ Configurado' : '✗ Não configurado');

async function testN8nWorkflow() {
  try {
    console.log('\n🧪 Iniciando teste do workflow de lembretes WhatsApp...');
    
    // 1. Buscar um profissional com configuração ativa de lembretes
    console.log('\n1️⃣ Buscando profissional com lembretes habilitados...');
    const { data: configs, error: configError } = await supabase
      .from('whatsapp_configs')
      .select('*')
      .eq('reminder_enabled', true)
      .limit(1);
    
    if (configError) {
      console.error('❌ Erro ao buscar configurações:', configError);
      return;
    }
    
    if (!configs || configs.length === 0) {
      console.log('❌ Nenhum profissional com lembretes habilitados encontrado');
      return;
    }
    
    const config = configs[0];
    console.log('✅ Profissional encontrado:', config.professional_id);
    
    // 2. Buscar um agendamento futuro para este profissional
    console.log('\n2️⃣ Buscando agendamento futuro...');
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const { data: appointments, error: appointmentError } = await supabase
      .from('appointments')
      .select('*')
      .eq('professional_id', config.professional_id)
      .gte('appointment_date', tomorrow.toISOString().split('T')[0])
      .neq('status', 'cancelled')
      .limit(1);
    
    if (appointmentError) {
      console.error('❌ Erro ao buscar agendamentos:', appointmentError);
      return;
    }
    
    let appointment;
    if (!appointments || appointments.length === 0) {
      console.log('⚠️ Nenhum agendamento futuro encontrado, criando um de teste...');
      
      // Criar um agendamento de teste
      const testAppointment = {
        professional_id: config.professional_id,
        client_name: 'Cliente Teste',
        client_phone: '5579996117137',
        appointment_date: tomorrow.toISOString().split('T')[0],
        appointment_time: '14:00:00',
        service_id: 1, // Assumindo que existe um serviço com ID 1
        status: 'confirmed'
      };
      
      const { data: newAppointment, error: createError } = await supabase
        .from('appointments')
        .insert([testAppointment])
        .select()
        .single();
      
      if (createError) {
        console.error('❌ Erro ao criar agendamento de teste:', createError);
        return;
      }
      
      appointment = newAppointment;
      console.log('✅ Agendamento de teste criado:', appointment.id);
    } else {
      appointment = appointments[0];
      console.log('✅ Agendamento encontrado:', appointment.id);
    }
    
    // 3. Verificar se existe uma conexão WhatsApp ativa
    console.log('\n3️⃣ Verificando conexão WhatsApp...');
    const { data: connections, error: connectionError } = await supabase
      .from('whatsapp_connection')
      .select('*')
      .eq('professional_id', config.professional_id)
      .eq('status', 'connected')
      .limit(1);
    
    if (connectionError) {
      console.error('❌ Erro ao buscar conexões:', connectionError);
      return;
    }
    
    if (!connections || connections.length === 0) {
      console.log('⚠️ Nenhuma conexão WhatsApp ativa encontrada, criando uma de teste...');
      
      // Criar uma conexão de teste
      const testConnection = {
        professional_id: config.professional_id,
        instance_name: 'test-instance',
        status: 'connected',
        evolution_api_url: 'https://api.evolutionapi.com',
        evolution_api_key: 'test-key'
      };
      
      const { data: newConnection, error: createConnectionError } = await supabase
        .from('whatsapp_connection')
        .insert([testConnection])
        .select()
        .single();
      
      if (createConnectionError) {
        console.error('❌ Erro ao criar conexão de teste:', createConnectionError);
        return;
      }
      
      console.log('✅ Conexão de teste criada:', newConnection.instance_name);
    } else {
      console.log('✅ Conexão WhatsApp ativa encontrada:', connections[0].instance_name);
    }
    
    // 4. Enviar webhook para o n8n
    console.log('\n4️⃣ Enviando webhook para o n8n...');
    const webhookUrl = `${N8N_WEBHOOK_URL}/webhook/whatsapp-reminder`;
    const payload = {
      appointment_id: appointment.id,
      professional_id: config.professional_id
    };
    
    console.log('📤 URL do webhook:', webhookUrl);
    console.log('📤 Payload:', JSON.stringify(payload, null, 2));
    
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    
    const responseText = await response.text();
    
    console.log('📥 Status da resposta:', response.status);
    console.log('📥 Resposta:', responseText);
    
    if (response.ok) {
      console.log('✅ Webhook enviado com sucesso!');
      
      // 5. Verificar logs de automação
      console.log('\n5️⃣ Verificando logs de automação...');
      await new Promise(resolve => setTimeout(resolve, 2000)); // Aguardar 2 segundos
      
      const { data: logs, error: logError } = await supabase
        .from('automation_logs')
        .select('*')
        .eq('appointment_id', appointment.id)
        .eq('event_type', 'reminder')
        .order('created_at', { ascending: false })
        .limit(1);
      
      if (logError) {
        console.error('❌ Erro ao buscar logs:', logError);
      } else if (logs && logs.length > 0) {
        console.log('✅ Log de automação encontrado:', logs[0].status);
      } else {
        console.log('⚠️ Nenhum log de automação encontrado ainda');
      }
      
      // 6. Verificar se o status do agendamento foi atualizado
      console.log('\n6️⃣ Verificando status do agendamento...');
      const { data: updatedAppointment, error: updateError } = await supabase
        .from('appointments')
        .select('reminder_sent, reminder_sent_at')
        .eq('id', appointment.id)
        .single();
      
      if (updateError) {
        console.error('❌ Erro ao verificar agendamento:', updateError);
      } else {
        console.log('📋 Status do lembrete:', updatedAppointment.reminder_sent ? 'Enviado' : 'Não enviado');
        if (updatedAppointment.reminder_sent_at) {
          console.log('📅 Enviado em:', updatedAppointment.reminder_sent_at);
        }
      }
      
    } else {
      console.log('❌ Falha ao enviar webhook');
    }
    
  } catch (error) {
    console.error('💥 Erro durante o teste:', error);
  }
}

// Instruções para configuração
console.log('📋 Instruções para configurar o workflow n8n:');
console.log('1. Importe o arquivo whatsapp-reminder-workflow.json no n8n');
console.log('2. Configure as credenciais do Supabase no n8n');
console.log('3. Ative o workflow');
console.log('4. Configure a Evolution API se necessário');
console.log('5. Execute este script para testar');

// Executar o teste
testN8nWorkflow().catch(error => {
  console.error('💥 Erro fatal:', error);
  process.exit(1);
});