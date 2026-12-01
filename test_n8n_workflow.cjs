const { createClient } = require('@supabase/supabase-js');
const fetch = require('node-fetch');

// Configuração do Supabase
const supabaseUrl = 'https://oujlbmfqsgwsxddgualz.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTczNzk5NzE0NSwiZXhwIjoyMDUzNTczMTQ1fQ.Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8';

const supabase = createClient(supabaseUrl, supabaseKey);

// URL do webhook do n8n (você precisará configurar isso no n8n)
const N8N_WEBHOOK_URL = 'http://localhost:5678/webhook/whatsapp-reminder';

async function testN8nWorkflow() {
  console.log('🧪 Testando workflow do n8n para lembretes WhatsApp...');
  
  try {
    // 1. Buscar um profissional com configuração ativa
    console.log('\n1. Buscando profissional com configuração ativa...');
    const { data: configs, error: configError } = await supabase
      .from('whatsapp_configs')
      .select('professional_id, reminder_enabled')
      .eq('reminder_enabled', true)
      .limit(1);
    
    if (configError) {
      throw new Error(`Erro ao buscar configurações: ${configError.message}`);
    }
    
    if (!configs || configs.length === 0) {
      throw new Error('Nenhuma configuração de lembrete ativa encontrada');
    }
    
    const professionalId = configs[0].professional_id;
    console.log(`✅ Profissional encontrado: ${professionalId}`);
    
    // 2. Buscar um agendamento futuro para este profissional
    console.log('\n2. Buscando agendamento futuro...');
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];
    
    const { data: appointments, error: appointmentError } = await supabase
      .from('appointments')
      .select('id, professional_id, client_name, client_phone, appointment_date, appointment_time, service_id, status')
      .eq('professional_id', professionalId)
      .gte('appointment_date', tomorrowStr)
      .eq('status', 'confirmed')
      .not('client_phone', 'is', null)
      .limit(1);
    
    if (appointmentError) {
      throw new Error(`Erro ao buscar agendamentos: ${appointmentError.message}`);
    }
    
    let appointmentId;
    
    if (!appointments || appointments.length === 0) {
      console.log('⚠️ Nenhum agendamento futuro encontrado, criando um de teste...');
      
      // Criar um agendamento de teste
      const testAppointment = {
        professional_id: professionalId,
        client_name: 'Cliente Teste N8N',
        client_phone: '5511999999999',
        appointment_date: tomorrowStr,
        appointment_time: '14:00:00',
        service_id: '00000000-0000-0000-0000-000000000001', // ID genérico
        status: 'confirmed',
        reminder_sent: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      
      const { data: newAppointment, error: createError } = await supabase
        .from('appointments')
        .insert([testAppointment])
        .select()
        .single();
      
      if (createError) {
        throw new Error(`Erro ao criar agendamento de teste: ${createError.message}`);
      }
      
      appointmentId = newAppointment.id;
      console.log(`✅ Agendamento de teste criado: ${appointmentId}`);
    } else {
      appointmentId = appointments[0].id;
      console.log(`✅ Agendamento encontrado: ${appointmentId}`);
    }
    
    // 3. Verificar se existe conexão WhatsApp ativa
    console.log('\n3. Verificando conexão WhatsApp...');
    const { data: connections, error: connectionError } = await supabase
      .from('whatsapp_connections')
      .select('*')
      .eq('professional_id', professionalId)
      .eq('status', 'connected')
      .limit(1);
    
    if (connectionError) {
      throw new Error(`Erro ao buscar conexões: ${connectionError.message}`);
    }
    
    if (!connections || connections.length === 0) {
      console.log('⚠️ Nenhuma conexão WhatsApp ativa encontrada, criando uma de teste...');
      
      // Criar uma conexão de teste
      const testConnection = {
        professional_id: professionalId,
        instance_name: 'test-instance',
        status: 'connected',
        evolution_api_url: 'http://localhost:8080',
        evolution_api_key: 'test-api-key',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      
      const { error: connectionCreateError } = await supabase
        .from('whatsapp_connections')
        .insert([testConnection]);
      
      if (connectionCreateError) {
        console.log(`⚠️ Erro ao criar conexão de teste: ${connectionCreateError.message}`);
        console.log('Continuando sem conexão ativa...');
      } else {
        console.log('✅ Conexão de teste criada');
      }
    } else {
      console.log(`✅ Conexão WhatsApp ativa encontrada: ${connections[0].instance_name}`);
    }
    
    // 4. Enviar webhook para o n8n
    console.log('\n4. Enviando webhook para o n8n...');
    
    const webhookPayload = {
      appointment_id: appointmentId,
      professional_id: professionalId,
      trigger_time: new Date().toISOString(),
      reminder_type: 'scheduled'
    };
    
    console.log('📤 Payload do webhook:', JSON.stringify(webhookPayload, null, 2));
    
    try {
      const response = await fetch(N8N_WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(webhookPayload),
        timeout: 30000
      });
      
      const responseText = await response.text();
      
      if (response.ok) {
        console.log('✅ Webhook enviado com sucesso!');
        console.log('📥 Resposta do n8n:', responseText);
        
        try {
          const responseJson = JSON.parse(responseText);
          if (responseJson.success) {
            console.log('🎉 Lembrete processado com sucesso pelo n8n!');
            console.log('📊 Dados:', JSON.stringify(responseJson.data, null, 2));
          } else {
            console.log('⚠️ Workflow executado mas com problemas:', responseJson.message);
          }
        } catch (parseError) {
          console.log('📄 Resposta não é JSON válido, mas webhook foi aceito');
        }
      } else {
        console.log(`❌ Erro no webhook: ${response.status} ${response.statusText}`);
        console.log('📄 Resposta:', responseText);
      }
    } catch (fetchError) {
      if (fetchError.code === 'ECONNREFUSED') {
        console.log('❌ Não foi possível conectar ao n8n. Verifique se:');
        console.log('   - O n8n está rodando em http://localhost:5678');
        console.log('   - O workflow foi importado e ativado');
        console.log('   - O webhook está configurado corretamente');
      } else {
        console.log(`❌ Erro ao enviar webhook: ${fetchError.message}`);
      }
    }
    
    // 5. Verificar logs de automação
    console.log('\n5. Verificando logs de automação...');
    const { data: logs, error: logError } = await supabase
      .from('automation_logs')
      .select('*')
      .eq('appointment_id', appointmentId)
      .eq('event_type', 'reminder')
      .order('created_at', { ascending: false })
      .limit(5);
    
    if (logError) {
      console.log(`⚠️ Erro ao buscar logs: ${logError.message}`);
    } else if (logs && logs.length > 0) {
      console.log(`✅ ${logs.length} log(s) de automação encontrado(s):`);
      logs.forEach((log, index) => {
        console.log(`   ${index + 1}. Status: ${log.status}, Canal: ${log.channel}, Criado: ${log.created_at}`);
      });
    } else {
      console.log('ℹ️ Nenhum log de automação encontrado ainda');
    }
    
    // 6. Verificar se o agendamento foi atualizado
    console.log('\n6. Verificando status do agendamento...');
    const { data: updatedAppointment, error: updateError } = await supabase
      .from('appointments')
      .select('reminder_sent, reminder_sent_at, updated_at')
      .eq('id', appointmentId)
      .single();
    
    if (updateError) {
      console.log(`⚠️ Erro ao verificar agendamento: ${updateError.message}`);
    } else {
      console.log('📋 Status do agendamento:');
      console.log(`   - Lembrete enviado: ${updatedAppointment.reminder_sent}`);
      console.log(`   - Data do envio: ${updatedAppointment.reminder_sent_at || 'N/A'}`);
      console.log(`   - Última atualização: ${updatedAppointment.updated_at}`);
    }
    
    console.log('\n🎯 Teste do workflow n8n concluído!');
    console.log('\n📋 Próximos passos:');
    console.log('   1. Importe o arquivo whatsapp-reminder-workflow.json no n8n');
    console.log('   2. Configure as credenciais do Supabase no n8n');
    console.log('   3. Ative o workflow');
    console.log('   4. Configure a Evolution API com uma instância real');
    console.log('   5. Execute este teste novamente');
    
  } catch (error) {
    console.error('❌ Erro durante o teste:', error.message);
    process.exit(1);
  }
}

// Executar o teste
testN8nWorkflow();