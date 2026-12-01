const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function createTestData() {
  console.log('🚀 Criando dados de teste...');
  
  try {
    // 1. Criar profissional de teste
    console.log('1. Criando profissional de teste...');
    const { data: professional, error: profError } = await supabase
      .from('professionals')
      .upsert({
        id: '660e8400-e29b-41d4-a716-446655440000',
        user_id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Dr. João Silva',
        phone: '(11) 99999-9999',
        address: 'Rua das Flores, 123 - São Paulo, SP',
        bio: 'Profissional especializado em consultas gerais com mais de 10 anos de experiência.',
        slug: 'dr-joao-silva'
      }, {
        onConflict: 'slug'
      });
    
    if (profError) {
      console.log('❌ Erro ao criar profissional:', profError);
    } else {
      console.log('✅ Profissional criado com sucesso');
    }

    // 2. Criar serviços
    console.log('2. Criando serviços...');
    const services = [
      {
        id: '770e8400-e29b-41d4-a716-446655440000',
        professional_id: '660e8400-e29b-41d4-a716-446655440000',
        name: 'Consulta Geral',
        description: 'Consulta médica geral para avaliação e diagnóstico.',
        duration: 60,
        price: 150.00,
        is_active: true
      },
      {
        id: '880e8400-e29b-41d4-a716-446655440000',
        professional_id: '660e8400-e29b-41d4-a716-446655440000',
        name: 'Consulta de Retorno',
        description: 'Consulta de acompanhamento e reavaliação.',
        duration: 30,
        price: 80.00,
        is_active: true
      },
      {
        id: '990e8400-e29b-41d4-a716-446655440000',
        professional_id: '660e8400-e29b-41d4-a716-446655440000',
        name: 'Exame Preventivo',
        description: 'Exame preventivo completo com orientações.',
        duration: 45,
        price: 120.00,
        is_active: true
      }
    ];

    const { data: servicesData, error: servicesError } = await supabase
      .from('services')
      .upsert(services, { onConflict: 'id' });
    
    if (servicesError) {
      console.log('❌ Erro ao criar serviços:', servicesError);
    } else {
      console.log('✅ Serviços criados com sucesso');
    }

    // 3. Criar slots de disponibilidade
    console.log('3. Criando slots de disponibilidade...');
    const availabilitySlots = [];
    
    // Segunda a Sexta (1-5)
    for (let day = 1; day <= 5; day++) {
      // Manhã: 08:00 - 12:00
      availabilitySlots.push({
        id: `aa0e8400-e29b-41d4-a716-44665544000${day}`,
        professional_id: '660e8400-e29b-41d4-a716-446655440000',
        day_of_week: day,
        start_time: '08:00',
        end_time: '12:00',
        duration_minutes: 30,
        is_active: true
      });
      
      // Tarde: 14:00 - 18:00
      availabilitySlots.push({
        id: `aa0e8400-e29b-41d4-a716-44665544001${day}`,
        professional_id: '660e8400-e29b-41d4-a716-446655440000',
        day_of_week: day,
        start_time: '14:00',
        end_time: '18:00',
        duration_minutes: 30,
        is_active: true
      });
    }

    const { data: slotsData, error: slotsError } = await supabase
      .from('availability_slots')
      .upsert(availabilitySlots, { onConflict: 'id' });
    
    if (slotsError) {
      console.log('❌ Erro ao criar slots:', slotsError);
    } else {
      console.log('✅ Slots de disponibilidade criados com sucesso');
    }

    // 4. Criar alguns agendamentos para hoje
    console.log('4. Criando agendamentos de exemplo...');
    const today = new Date().toISOString().split('T')[0];
    
    const appointments = [
      {
        id: 'bb0e8400-e29b-41d4-a716-446655440001',
        professional_id: '660e8400-e29b-41d4-a716-446655440000',
        service_id: '770e8400-e29b-41d4-a716-446655440000',
        client_name: 'Maria Santos',
        client_phone: '(11) 88888-8888',
        client_email: 'maria@email.com',
        appointment_date: today,
        appointment_time: '09:00',
        duration_minutes: 60,
        total_price: 150.00,
        status: 'confirmed',
        notes: 'Primeira consulta'
      },
      {
        id: 'bb0e8400-e29b-41d4-a716-446655440002',
        professional_id: '660e8400-e29b-41d4-a716-446655440000',
        service_id: '880e8400-e29b-41d4-a716-446655440000',
        client_name: 'Pedro Oliveira',
        client_phone: '(11) 77777-7777',
        client_email: 'pedro@email.com',
        appointment_date: today,
        appointment_time: '15:00',
        duration: 30,
        total_price: 80.00,
        status: 'pending',
        notes: 'Retorno para exames'
      }
    ];

    const { data: appointmentsData, error: appointmentsError } = await supabase
      .from('appointments')
      .upsert(appointments, { onConflict: 'id' });
    
    if (appointmentsError) {
      console.log('❌ Erro ao criar agendamentos:', appointmentsError);
    } else {
      console.log('✅ Agendamentos criados com sucesso');
    }

    // 5. Verificar dados criados
    console.log('\n📊 Verificando dados criados...');
    
    const { data: profCount } = await supabase
      .from('professionals')
      .select('*', { count: 'exact' })
      .eq('slug', 'dr-joao-silva');
    
    const { data: servicesCount } = await supabase
      .from('services')
      .select('*', { count: 'exact' })
      .eq('professional_id', '660e8400-e29b-41d4-a716-446655440000');
    
    const { data: slotsCount } = await supabase
      .from('availability_slots')
      .select('*', { count: 'exact' })
      .eq('professional_id', '660e8400-e29b-41d4-a716-446655440000');
    
    const { data: appointmentsCount } = await supabase
      .from('appointments')
      .select('*', { count: 'exact' })
      .eq('professional_id', '660e8400-e29b-41d4-a716-446655440000')
      .eq('appointment_date', today);

    console.log(`✅ Profissionais: ${profCount?.length || 0}`);
    console.log(`✅ Serviços: ${servicesCount?.length || 0}`);
    console.log(`✅ Slots de disponibilidade: ${slotsCount?.length || 0}`);
    console.log(`✅ Agendamentos para hoje: ${appointmentsCount?.length || 0}`);
    
    console.log('\n🎉 Dados de teste criados com sucesso!');
    console.log('🔗 URL de teste: http://localhost:5174/booking/dr-joao-silva');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

createTestData();