const { createClient } = require('@supabase/supabase-js');
const https = require('https');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function testValidationFix() {
  console.log('🧪 Testando correção da validação...');
  
  try {
    // Criar um agendamento bem no futuro para garantir que passe na validação
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 7); // 7 dias no futuro
    
    const professionalId = '87aebc36-62b9-4481-bb3b-4b997b8149b2';
    
    console.log('🔧 Criando agendamento de teste bem no futuro...');
    const { data: newAppointment, error: createError } = await supabase
      .from('appointments')
      .insert({
        professional_id: professionalId,
        client_name: 'Cliente Teste Validação',
        client_phone: '79999888777',
        appointment_date: futureDate.toISOString().split('T')[0],
        appointment_time: '15:00:00',
        status: 'confirmed',
        reminder_sent: false
      })
      .select()
      .single();
    
    if (createError) {
      console.error('❌ Erro ao criar agendamento:', createError);
      return;
    }
    
    console.log('✅ Agendamento criado:', newAppointment.id);
    console.log(`📅 Data: ${newAppointment.appointment_date}`);
    console.log(`⏰ Hora: ${newAppointment.appointment_time}`);
    
    // Testar o webhook
    const testPayload = {
      appointment_id: newAppointment.id,
      professional_id: newAppointment.professional_id
    };
    
    console.log('\n🧪 Testando workflow com agendamento futuro...');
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
          console.log('⏳ Aguardando 15 segundos para verificar resultado...');
          
          setTimeout(async () => {
            // Verificar se o agendamento foi atualizado
            const { data: updatedAppointment } = await supabase
              .from('appointments')
              .select('reminder_sent, reminder_sent_at')
              .eq('id', newAppointment.id)
              .single();
            
            console.log('\n📋 Status final do agendamento:');
            console.log(`   Lembrete enviado: ${updatedAppointment?.reminder_sent || false}`);
            console.log(`   Data do envio: ${updatedAppointment?.reminder_sent_at || 'null'}`);
            
            if (updatedAppointment?.reminder_sent) {
              console.log('\n🎉 SUCESSO! A validação foi corrigida!');
              console.log('✅ O workflow passou na validação e completou com sucesso.');
            } else {
              console.log('\n⚠️  A validação passou mas o workflow não completou.');
              console.log('💡 Verifique os logs do n8n para identificar o erro.');
            }
            
            // Limpar o agendamento de teste
            await supabase
              .from('appointments')
              .delete()
              .eq('id', newAppointment.id);
            
            console.log('🧹 Agendamento de teste removido.');
            process.exit(0);
          }, 15000);
        } else {
          console.log('❌ Webhook retornou erro');
          
          // Limpar o agendamento de teste
          supabase
            .from('appointments')
            .delete()
            .eq('id', newAppointment.id)
            .then(() => {
              process.exit(1);
            });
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
}, 25000);

testValidationFix();