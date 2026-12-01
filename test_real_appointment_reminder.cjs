const { createClient } = require('@supabase/supabase-js');
const https = require('https');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function testRealAppointmentReminder() {
  console.log('🔍 Buscando agendamento de teste...');
  
  try {
    // Buscar um agendamento futuro que ainda não teve lembrete enviado
    const { data: appointments, error } = await supabase
      .from('appointments')
      .select('id, professional_id, appointment_date, appointment_time, client_name, client_phone, reminder_sent')
      .gte('appointment_date', new Date().toISOString().split('T')[0]) // Data >= hoje
      .eq('reminder_sent', false)
      .not('client_phone', 'is', null)
      .limit(1);
    
    if (error) {
      console.error('❌ Erro ao buscar agendamentos:', error);
      return;
    }
    
    if (!appointments || appointments.length === 0) {
      console.log('❌ Nenhum agendamento futuro encontrado para teste');
      return;
    }
    
    const appointment = appointments[0];
    console.log('📅 Agendamento encontrado:');
    console.log(`   ID: ${appointment.id}`);
    console.log(`   Cliente: ${appointment.client_name}`);
    console.log(`   Telefone: ${appointment.client_phone}`);
    console.log(`   Data: ${appointment.appointment_date}`);
    console.log(`   Hora: ${appointment.appointment_time}`);
    console.log(`   Lembrete enviado: ${appointment.reminder_sent}`);
    
    // Testar o webhook com dados reais
    const testPayload = {
      appointment_id: appointment.id,
      professional_id: appointment.professional_id
    };
    
    console.log('\n🧪 Testando workflow com agendamento real...');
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
          console.log('⏳ Aguardando 5 segundos para verificar logs...');
          
          setTimeout(async () => {
            // Verificar se o agendamento foi atualizado
            const { data: updatedAppointment } = await supabase
              .from('appointments')
              .select('reminder_sent, reminder_sent_at')
              .eq('id', appointment.id)
              .single();
            
            if (updatedAppointment) {
              console.log('\n📋 Status do agendamento após teste:');
              console.log(`   Lembrete enviado: ${updatedAppointment.reminder_sent}`);
              console.log(`   Data do envio: ${updatedAppointment.reminder_sent_at}`);
            }
            
            process.exit(0);
          }, 5000);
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
}, 15000);

testRealAppointmentReminder();