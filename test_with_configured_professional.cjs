const { createClient } = require('@supabase/supabase-js');
const https = require('https');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function testWithConfiguredProfessional() {
  console.log('🔍 Buscando profissional com configuração completa...');
  
  try {
    // Buscar profissional que tem configuração WhatsApp ativa
    const professionalId = '87aebc36-62b9-4481-bb3b-4b997b8149b2'; // Este tem conexão configurada
    
    // Verificar se tem agendamento para este profissional
    const { data: appointments, error } = await supabase
      .from('appointments')
      .select('id, professional_id, appointment_date, appointment_time, client_name, client_phone, reminder_sent')
      .eq('professional_id', professionalId)
      .gte('appointment_date', new Date().toISOString().split('T')[0])
      .eq('reminder_sent', false)
      .not('client_phone', 'is', null)
      .limit(1);
    
    if (error) {
      console.error('❌ Erro ao buscar agendamentos:', error);
      return;
    }
    
    if (!appointments || appointments.length === 0) {
      console.log('❌ Nenhum agendamento encontrado para este profissional');
      
      // Criar um agendamento de teste
      console.log('🔧 Criando agendamento de teste...');
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      const { data: newAppointment, error: createError } = await supabase
        .from('appointments')
        .insert({
          professional_id: professionalId,
          client_name: 'Cliente Teste',
          client_phone: '79999999999',
          appointment_date: tomorrow.toISOString().split('T')[0],
          appointment_time: '14:00:00',
          service_id: 'test-service-id',
          status: 'confirmed',
          reminder_sent: false
        })
        .select()
        .single();
      
      if (createError) {
        console.error('❌ Erro ao criar agendamento:', createError);
        return;
      }
      
      console.log('✅ Agendamento de teste criado:', newAppointment.id);
      appointments = [newAppointment];
    }
    
    const appointment = appointments[0];
    console.log('📅 Agendamento encontrado:');
    console.log(`   ID: ${appointment.id}`);
    console.log(`   Cliente: ${appointment.client_name}`);
    console.log(`   Telefone: ${appointment.client_phone}`);
    console.log(`   Data: ${appointment.appointment_date}`);
    console.log(`   Hora: ${appointment.appointment_time}`);
    
    // Verificar configuração WhatsApp do profissional
    const { data: config } = await supabase
      .from('whatsapp_configs')
      .select('*')
      .eq('professional_id', professionalId)
      .single();
    
    if (!config) {
      console.log('🔧 Criando configuração WhatsApp...');
      await supabase
        .from('whatsapp_configs')
        .insert({
          professional_id: professionalId,
          reminder_enabled: true
        });
    }
    
    console.log('✅ Configuração WhatsApp verificada');
    
    // Testar o webhook
    const testPayload = {
      appointment_id: appointment.id,
      professional_id: appointment.professional_id
    };
    
    console.log('\n🧪 Testando workflow...');
    console.log('📤 Enviando payload:', JSON.stringify(testPayload, null, 2));
    
    const postData = JSON.stringify(testPayload);
    
    const options = {
      hostname: 'n8n.ab7digital.com.br',
      port: 443,
      path: '/webhook/whatsapp-reminder',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };
    
    const req = https.request(options, (res) => {
      console.log(`\n📊 Status: ${res.statusCode}`);
      
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        console.log('📥 Resposta:');
        try {
          const response = JSON.parse(data);
          console.log(JSON.stringify(response, null, 2));
        } catch (e) {
          console.log(data);
        }
        
        if (res.statusCode === 200) {
          console.log('\n✅ Webhook respondeu com sucesso!');
          console.log('⏳ Aguardando 10 segundos para verificar resultado...');
          
          setTimeout(async () => {
            // Verificar se o agendamento foi atualizado
            const { data: updatedAppointment } = await supabase
              .from('appointments')
              .select('reminder_sent, reminder_sent_at')
              .eq('id', appointment.id)
              .single();
            
            console.log('\n📋 Status final do agendamento:');
            console.log(`   Lembrete enviado: ${updatedAppointment?.reminder_sent || false}`);
            console.log(`   Data do envio: ${updatedAppointment?.reminder_sent_at || 'null'}`);
            
            if (updatedAppointment?.reminder_sent) {
              console.log('\n🎉 SUCESSO! O workflow funcionou corretamente!');
              console.log('✅ A validação foi aprovada e o lembrete foi processado.');
            } else {
              console.log('\n⚠️  O workflow iniciou mas não completou.');
              console.log('💡 Isso pode indicar erro em algum nó após a validação.');
            }
            
            process.exit(0);
          }, 10000);
        } else {
          console.log('❌ Webhook retornou erro');
          process.exit(1);
        }
      });
    });
    
    req.on('error', (e) => {
      console.error('❌ Erro na requisição:', e.message);
      process.exit(1);
    });
    
    req.write(postData);
    req.end();
    
  } catch (error) {
    console.error('❌ Erro durante o teste:', error.message);
    process.exit(1);
  }
}

// Timeout para evitar que o script trave
setTimeout(() => {
  console.log('⏰ Timeout atingido');
  process.exit(0);
}, 20000);

testWithConfiguredProfessional();