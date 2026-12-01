const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);

async function testWorkflow() {
  try {
    console.log('📅 Criando agendamento para amanhã...');
    
    // Create a test appointment for tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowDate = tomorrow.toISOString().split('T')[0];
    
    const testAppointment = {
      professional_id: '87aebc36-62b9-4481-bb3b-4b997b8149b2',
      client_name: 'Cliente Teste Futuro',
      client_phone: '5579996117137',
      appointment_date: tomorrowDate,
      appointment_time: '14:00:00', // 2 PM tomorrow
      status: 'confirmed',
      reminder_sent: false,
      reminder_sent_at: null
    };
    
    console.log('📝 Dados do agendamento:');
    console.log('   Data:', testAppointment.appointment_date);
    console.log('   Hora:', testAppointment.appointment_time);
    console.log('   Cliente:', testAppointment.client_name);
    console.log('   Telefone:', testAppointment.client_phone);
    
    const { data: newAppointment, error: createError } = await supabase
      .from('appointments')
      .insert(testAppointment)
      .select()
      .single();
      
    if (createError) {
      console.error('❌ Erro ao criar agendamento:', createError);
      return;
    }
    
    console.log('✅ Agendamento criado com ID:', newAppointment.id);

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
      appointment_id: newAppointment.id,
      professional_id: newAppointment.professional_id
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
        .eq('id', newAppointment.id)
        .single();
        
      console.log('\n📋 Status final do agendamento:');
      console.log('   Lembrete enviado:', finalAppointment?.reminder_sent || false);
      console.log('   Data do envio:', finalAppointment?.reminder_sent_at || 'null');
      
      if (finalAppointment?.reminder_sent) {
        console.log('\n🎉 SUCESSO! O workflow completou corretamente!');
        console.log('\n🧹 Limpando agendamento de teste...');
        await supabase.from('appointments').delete().eq('id', newAppointment.id);
        console.log('✅ Agendamento de teste removido.');
      } else {
        console.log('\n⚠️  O workflow iniciou mas não completou.');
        console.log('💡 Verifique os logs do n8n para mais detalhes.');
        console.log('\n🧹 Limpando agendamento de teste...');
        await supabase.from('appointments').delete().eq('id', newAppointment.id);
        console.log('✅ Agendamento de teste removido.');
      }
    } else {
      console.log('\n❌ Erro na requisição!');
      console.log('\n🧹 Limpando agendamento de teste...');
      await supabase.from('appointments').delete().eq('id', newAppointment.id);
      console.log('✅ Agendamento de teste removido.');
    }

  } catch (error) {
    console.error('❌ Erro:', error.message);
  }
}

testWorkflow();