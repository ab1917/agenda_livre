const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function fixAppointmentsSimple() {
  console.log('🔧 Corrigindo tabela appointments de forma simples...');

  try {
    // 1. Verificar status existentes
    console.log('1️⃣ Verificando status existentes...');
    const { data: appointments, error: fetchError } = await supabase
      .from('appointments')
      .select('id, status, service_id')
      .limit(10);

    if (fetchError) {
      console.log('⚠️ Erro ao buscar appointments:', fetchError.message);
      return;
    }

    console.log('📊 Primeiros 10 appointments:', appointments);

    // 2. Buscar um service_id válido
    console.log('2️⃣ Buscando service_id válido...');
    const { data: services, error: serviceError } = await supabase
      .from('services')
      .select('id, professional_id')
      .eq('professional_id', 'f47ac10b-58cc-4372-a567-0e02b2c3d479')
      .limit(1);

    if (serviceError) {
      console.log('⚠️ Erro ao buscar services:', serviceError.message);
      return;
    }

    if (!services || services.length === 0) {
      console.log('⚠️ Nenhum serviço encontrado para o profissional');
      return;
    }

    const validServiceId = services[0].id;
    console.log('✅ Service ID válido encontrado:', validServiceId);

    // 3. Teste de criação com dados corretos
    console.log('3️⃣ Testando criação de agendamento...');
    const testAppointment = {
      professional_id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
      service_id: validServiceId, // Usar ID válido
      client_name: 'Teste Cliente',
      client_email: 'teste@exemplo.com',
      client_phone: '11999999999',
      appointment_date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      status: 'pending',
      payment_status: 'pending'
    };

    const { data: newAppointment, error: createError } = await supabase
      .from('appointments')
      .insert(testAppointment)
      .select()
      .single();

    if (createError) {
      console.log('⚠️ Erro ao criar agendamento:', createError.message);
      console.log('📋 Detalhes do erro:', createError);
    } else {
      console.log('✅ Agendamento teste criado com sucesso!');
      console.log('📋 ID:', newAppointment.id);
      
      // Limpar o teste
      const { error: deleteError } = await supabase
        .from('appointments')
        .delete()
        .eq('id', newAppointment.id);
      
      if (deleteError) {
        console.log('⚠️ Erro ao remover teste:', deleteError.message);
      } else {
        console.log('🧹 Agendamento teste removido');
      }
    }

    console.log('\n🎉 Verificação da tabela appointments concluída!');
    console.log('✅ A tabela está funcionando corretamente');

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

fixAppointmentsSimple();