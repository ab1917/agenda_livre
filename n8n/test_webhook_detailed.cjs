#!/usr/bin/env node

/**
 * Script detalhado para testar o webhook e verificar logs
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

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const N8N_BASE_URL = process.env.N8N_WEBHOOK_URL || 'http://localhost:5678';
const N8N_WEBHOOK_URL = N8N_BASE_URL.replace(/\/webhook\/?$/, '');

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

console.log('🔧 Configurações:');
console.log('   SUPABASE_URL:', SUPABASE_URL);
console.log('   N8N_WEBHOOK_URL:', N8N_WEBHOOK_URL);
console.log('   N8N_API_KEY:', process.env.N8N_API_KEY ? '✓ Configurado' : '✗ Não configurado');

async function checkRecentLogs() {
  console.log('\n🔍 Verificando logs recentes de automação...');
  
  const { data: logs, error } = await supabase
    .from('automation_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(10);
  
  if (error) {
    console.error('❌ Erro ao buscar logs:', error);
    return;
  }
  
  console.log(`✅ Encontrados ${logs.length} logs recentes`);
  
  if (logs.length > 0) {
    console.log('\n📋 Últimos logs:');
    logs.forEach((log, index) => {
      console.log(`\n${index + 1}. Log ${log.id}:`);
      console.log(`   Tipo: ${log.event_type}`);
      console.log(`   Status: ${log.status}`);
      console.log(`   Profissional: ${log.professional_id}`);
      console.log(`   Agendamento: ${log.appointment_id || 'N/A'}`);
      console.log(`   Criado: ${new Date(log.created_at).toLocaleString('pt-BR')}`);
      
      if (log.error_message) {
        console.log(`   ❌ Erro: ${log.error_message}`);
      }
    });
  }
}

async function testWebhookWithMonitoring() {
  try {
    console.log('\n🧪 Testando webhook com monitoramento detalhado...');
    
    // Buscar dados para teste
    const { data: configs } = await supabase
      .from('whatsapp_configs')
      .select('*')
      .eq('reminder_enabled', true)
      .limit(1);
    
    if (!configs || configs.length === 0) {
      console.log('❌ Nenhuma configuração de lembrete ativa encontrada');
      return;
    }
    
    const config = configs[0];
    console.log('✅ Usando profissional:', config.professional_id);
    
    // Buscar um agendamento
    const { data: appointments } = await supabase
      .from('appointments')
      .select('*')
      .eq('professional_id', config.professional_id)
      .limit(1);
    
    if (!appointments || appointments.length === 0) {
      console.log('❌ Nenhum agendamento encontrado');
      return;
    }
    
    const appointment = appointments[0];
    console.log('✅ Usando agendamento:', appointment.id);
    
    // Marcar timestamp antes do teste
    const testStartTime = new Date().toISOString();
    console.log('⏰ Iniciando teste em:', new Date(testStartTime).toLocaleString('pt-BR'));
    
    // Enviar webhook
    const webhookUrl = `${N8N_WEBHOOK_URL}/webhook/whatsapp-reminder`;
    const payload = {
      appointment_id: appointment.id,
      professional_id: config.professional_id
    };
    
    console.log('\n📤 Enviando webhook...');
    console.log('   URL:', webhookUrl);
    console.log('   Payload:', JSON.stringify(payload, null, 2));
    
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    
    const responseText = await response.text();
    
    console.log('\n📥 Resposta do webhook:');
    console.log('   Status:', response.status);
    console.log('   Resposta:', responseText);
    
    if (!response.ok) {
      console.log('❌ Webhook falhou');
      return;
    }
    
    console.log('✅ Webhook enviado com sucesso!');
    
    // Aguardar e verificar logs múltiplas vezes
    const checkIntervals = [2, 5, 10, 15, 30]; // segundos
    
    for (const interval of checkIntervals) {
      console.log(`\n⏳ Aguardando ${interval} segundos...`);
      await new Promise(resolve => setTimeout(resolve, interval * 1000));
      
      console.log(`\n🔍 Verificando logs após ${interval}s...`);
      
      // Buscar logs criados após o teste
      const { data: newLogs, error: logError } = await supabase
        .from('automation_logs')
        .select('*')
        .gte('created_at', testStartTime)
        .order('created_at', { ascending: false });
      
      if (logError) {
        console.error('❌ Erro ao buscar logs:', logError);
        continue;
      }
      
      if (newLogs && newLogs.length > 0) {
        console.log(`✅ Encontrados ${newLogs.length} novos logs!`);
        
        newLogs.forEach((log, index) => {
          console.log(`\n   ${index + 1}. Log ${log.id}:`);
          console.log(`      Tipo: ${log.event_type}`);
          console.log(`      Status: ${log.status}`);
          console.log(`      Canal: ${log.channel || 'N/A'}`);
          console.log(`      Criado: ${new Date(log.created_at).toLocaleString('pt-BR')}`);
          
          if (log.error_message) {
            console.log(`      ❌ Erro: ${log.error_message}`);
          }
          
          if (log.response_data) {
            try {
              const responseData = typeof log.response_data === 'string' 
                ? JSON.parse(log.response_data) 
                : log.response_data;
              console.log(`      📊 Dados da resposta:`, JSON.stringify(responseData, null, 8));
            } catch (e) {
              console.log(`      📊 Dados da resposta (raw):`, log.response_data);
            }
          }
        });
        
        // Se encontrou logs, verificar se o agendamento foi atualizado
        const { data: updatedAppointment } = await supabase
          .from('appointments')
          .select('reminder_sent, reminder_sent_at, updated_at')
          .eq('id', appointment.id)
          .single();
        
        if (updatedAppointment) {
          console.log('\n📋 Status do agendamento:');
          console.log('   Lembrete enviado:', updatedAppointment.reminder_sent ? '✅ Sim' : '❌ Não');
          if (updatedAppointment.reminder_sent_at) {
            console.log('   Enviado em:', new Date(updatedAppointment.reminder_sent_at).toLocaleString('pt-BR'));
          }
          console.log('   Atualizado em:', new Date(updatedAppointment.updated_at).toLocaleString('pt-BR'));
        }
        
        break; // Parar de verificar se encontrou logs
      } else {
        console.log('⚠️ Nenhum novo log encontrado ainda...');
      }
    }
    
    console.log('\n🏁 Teste concluído!');
    
  } catch (error) {
    console.error('💥 Erro durante o teste:', error);
  }
}

async function main() {
  console.log('🧪 Iniciando teste detalhado do webhook...');
  
  await checkRecentLogs();
  await testWebhookWithMonitoring();
  
  console.log('\n💡 Dicas para debug:');
  console.log('1. Se não aparecerem logs, o workflow pode não estar ativo no n8n');
  console.log('2. Verifique as credenciais do Supabase no n8n');
  console.log('3. Teste o workflow manualmente no n8n primeiro');
  console.log('4. Verifique se a Evolution API está respondendo');
}

main().catch(error => {
  console.error('💥 Erro fatal:', error);
  process.exit(1);
});