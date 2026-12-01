const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function testWithExistingService() {
  console.log('🔧 Testando com service_id existente...');

  try {
    // Usar um service_id que já existe nos appointments
    const existingServiceId = '322d0a16-44ad-4880-b763-e3cd8dc13a6c';
    
    // Buscar o professional_id deste serviço
    const { data: service, error: serviceError } = await supabase
      .from('services')
      .select('professional_id, name')
      .eq('id', existingServiceId)
      .single();

    if (serviceError) {
      console.log('⚠️ Erro ao buscar serviço:', serviceError.message);
      return;
    }

    console.log('✅ Serviço encontrado:', service);

    // Teste de criação com dados corretos
    const testAppointment = {
      professional_id: service.professional_id,
      service_id: existingServiceId,
      client_name: 'Teste Cliente',
      client_email: 'teste@exemplo.com',
      client_phone: '11999999999',
      appointment_date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      status: 'pending',
      payment_status: 'pending'
    };

    console.log('🧪 Tentando criar agendamento...');
    const { data: newAppointment, error: createError } = await supabase
      .from('appointments')
      .insert(testAppointment)
      .select()
      .single();

    if (createError) {
      console.log('⚠️ Erro ao criar agendamento:', createError.message);
      console.log('📋 Código do erro:', createError.code);
      console.log('📋 Detalhes:', createError.details);
    } else {
      console.log('✅ Agendamento teste criado com sucesso!');
      console.log('📋 ID:', newAppointment.id);
      
      // Limpar o teste
      const { error: deleteError } = await supabase
        .from('appointments')
        .delete()
        .eq('id', newAppointment.id);
      
      if (!deleteError) {
        console.log('🧹 Agendamento teste removido');
      }
    }

    console.log('\n🎉 Teste concluído!');

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

testWithExistingService();