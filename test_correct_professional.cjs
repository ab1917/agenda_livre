const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);

async function testWorkflow() {
  try {
    console.log('🔍 Buscando agendamento para o profissional correto...');
    
    // Find an appointment for the professional with correct WhatsApp setup
    const { data: appointments, error: appointmentError } = await supabase
      .from('appointments')
      .select('*')
      .eq('professional_id', '87aebc36-62b9-4481-bb3b-4b997b8149b2')
      .eq('status', 'confirmed')
      .not('client_phone', 'is', null)
      .limit(1);

    if (appointmentError) {
      console.error('❌ Erro ao buscar agendamentos:', appointmentError);
      return;
    }

    if (!appointments || appointments.length === 0) {
      console.log('📅 Nenhum agendamento encontrado. Criando um agendamento de teste...');
      
      // Create a test appointment
      const testAppointment = {
        id: 'test-' + Date.now(),
        professional_id: '87aebc36-62b9-4481-bb3b-4b997b8149b2',
        client_name: 'Cliente Teste',
        client_phone: '5579996117137',
        appointment_date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Tomorrow
        appointment_time: '10:00:00',
        status: 'confirmed',
        reminder_sent: false
      };
      
      const { data: newAppointment, error: createError } = await supabase
        .from('appointments')
        .insert(testAppointment)
        .select()
        .single();
        
      if (createError) {
        console.error('❌ Erro ao criar agendamento:', createError);
        return;
      }
      
      console.log('✅ Agendamento de teste criado:', newAppointment.id);
      appointments[0] = newAppointment;
    }

    const appointment = appointments[0];
    console.log('📅 Agendamento encontrado:');
    console.log('   ID:', appointment.id);
    console.log('   Cliente:', appointment.client_name);
    console.log('   Telefone:', appointment.client_phone);
    console.log('   Data:', appointment.appointment_date);
    console.log('   Hora:', appointment.appointment_time);
    console.log('   Professional ID:', appointment.professional_id);

    // Verify WhatsApp connection
    const { data: connection, error: connectionError } = await supabase
      .from('whatsapp_connection')
      .select('*')
      .eq('professional_id', '87aebc36-62b9-4481-bb3b-4b997b8149b2')
      .eq('status', 'connected')
      .single();

    if (connectionError || !connection) {
      console.error('❌ Conexão WhatsApp não encontrada para este profissional');
      return;
    }

    console.log('✅ Conexão WhatsApp verificada:');
    console.log('   Instance:', connection.instance_name);
    console.log('   Status:', connection.status);
    console.log('   API URL:', connection.evolution_api_url ? 'Configurada' : 'Não configurada');
    console.log('   API Key:', connection.evolution_api_key ? 'Configurada' : 'Não configurada');

    console.log('\n🧪 Testando workflow...');
    
    const payload = {
      appointment_id: appointment.id,
      professional_id: appointment.professional_id
    };
    
    console.log('📤 Enviando payload:', JSON.stringify(payload, null, 2));

    const response = await fetch('https://n8n.ab7digital.com.br/webhook/whatsapp-reminder', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    console.log('\n📊 Status:', response.status);
    
    const responseText = await response.text();
    let responseData;
    try {
      responseData = JSON.parse(responseText);
    } catch {
      responseData = responseText;
    }
    
    console.log('📥 Resposta:');
    console.log(JSON.stringify(responseData, null, 2));

    if (response.ok) {
      console.log('\n✅ Webhook respondeu com sucesso!');
      console.log('⏳ Aguardando 15 segundos para verificar resultado...');
      
      await new Promise(resolve => setTimeout(resolve, 15000));
      
      // Check final status
      const { data: finalAppointment } = await supabase
        .from('appointments')
        .select('reminder_sent, reminder_sent_at')
        .eq('id', appointment.id)
        .single();
        
      console.log('\n📋 Status final do agendamento:');
      console.log('   Lembrete enviado:', finalAppointment?.reminder_sent || false);
      console.log('   Data do envio:', finalAppointment?.reminder_sent_at || 'null');
      
      if (finalAppointment?.reminder_sent) {
        console.log('\n🎉 SUCESSO! O workflow completou corretamente!');
      } else {
        console.log('\n⚠️  O workflow iniciou mas não completou.');
        console.log('💡 Verifique os logs do n8n para mais detalhes.');
      }
    } else {
      console.log('\n❌ Erro na requisição!');
    }

  } catch (error) {
    console.error('❌ Erro:', error.message);
  }
}

testWorkflow();