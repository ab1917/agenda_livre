#!/usr/bin/env node

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

// Configurações do Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function testTrigger() {
  console.log('🧪 TESTE FINAL DO TRIGGER DE CONFIRMAÇÃO');
  console.log('=========================================\n');
  
  try {
    // 1. Buscar um profissional com WhatsApp conectado
    console.log('1. 🔍 Buscando profissional com WhatsApp conectado...');
    
    const { data: professionals, error: profError } = await supabase
      .from('professionals')
      .select(`
        id, name, whatsapp_number,
        whatsapp_connection!inner(status)
      `)
      .eq('whatsapp_connection.status', 'connected')
      .limit(1);
    
    if (profError || !professionals || professionals.length === 0) {
      console.log('❌ Nenhum profissional com WhatsApp conectado encontrado');
      return;
    }
    
    const professional = professionals[0];
    console.log('✅ Profissional encontrado:', professional.name);
    
    // 2. Buscar um serviço do profissional
    console.log('\n2. 🔍 Buscando serviço do profissional...');
    
    const { data: services, error: serviceError } = await supabase
      .from('services')
      .select('id, name')
      .eq('professional_id', professional.id)
      .limit(1);
    
    if (serviceError || !services || services.length === 0) {
      console.log('❌ Nenhum serviço encontrado para o profissional');
      return;
    }
    
    const service = services[0];
    console.log('✅ Serviço encontrado:', service.name);
    
    // 3. Criar um agendamento de teste
    console.log('\n3. 📅 Criando agendamento de teste...');
    
    const testAppointment = {
      professional_id: professional.id,
      service_id: service.id,
      appointment_date: '2024-01-20',
      appointment_time: '10:00:00',
      client_name: 'Cliente Teste Trigger',
      client_phone: '79999999999',
      confirmation_code: 'TRIGGER' + Date.now(),
      status: 'confirmed',
      duration_minutes: 60,
      total_price: 100.00
    };
    
    const { data: appointment, error: appointmentError } = await supabase
      .from('appointments')
      .insert(testAppointment)
      .select()
      .single();
    
    if (appointmentError) {
      console.log('❌ Erro ao criar agendamento:', appointmentError);
      return;
    }
    
    console.log('✅ Agendamento criado:', appointment.id);
    
    // 4. Aguardar um pouco para o trigger executar
    console.log('\n4. ⏳ Aguardando trigger executar (5 segundos)...');
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // 5. Verificar se o log foi criado
    console.log('\n5. 📋 Verificando logs de automação...');
    
    const { data: logs, error: logError } = await supabase
      .from('automation_logs')
      .select('*')
      .eq('appointment_id', appointment.id)
      .eq('type', 'whatsapp_confirmation')
      .order('created_at', { ascending: false });
    
    if (logError) {
      console.log('❌ Erro ao buscar logs:', logError);
    } else if (logs && logs.length > 0) {
      console.log('✅ Trigger funcionando! Log encontrado:');
      console.log('📊 Status da resposta:', logs[0].response_status);
      console.log('📄 Payload enviado:', JSON.stringify(logs[0].payload, null, 2));
      
      if (logs[0].response_status === 200) {
        console.log('🎯 Webhook do n8n foi chamado com sucesso!');
      } else {
        console.log('⚠️  Webhook foi chamado mas retornou status:', logs[0].response_status);
      }
    } else {
      console.log('❌ Nenhum log encontrado - trigger pode não estar funcionando');
    }
    
    // 6. Limpar agendamento de teste
    console.log('\n6. 🧹 Limpando agendamento de teste...');
    
    const { error: deleteError } = await supabase
      .from('appointments')
      .delete()
      .eq('id', appointment.id);
    
    if (deleteError) {
      console.log('⚠️  Erro ao deletar agendamento de teste:', deleteError);
    } else {
      console.log('✅ Agendamento de teste removido');
    }
    
    console.log('\n🎯 TESTE CONCLUÍDO!');
    console.log('📋 Se o log foi encontrado com status 200, o fluxo está funcionando perfeitamente!');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

testTrigger();