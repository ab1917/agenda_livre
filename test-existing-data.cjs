const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function testExistingData() {
  console.log('🔍 Verificando dados existentes no banco...');
  
  try {
    // Verificar profissionais existentes
    console.log('\n1. Verificando profissionais existentes...');
    const { data: professionals, error: profError } = await supabase
      .from('professionals')
      .select('*')
      .limit(5);
    
    if (profError) {
      console.log('❌ Erro ao buscar profissionais:', profError);
    } else {
      console.log(`✅ Encontrados ${professionals?.length || 0} profissionais`);
      if (professionals && professionals.length > 0) {
        professionals.forEach(prof => {
          console.log(`   - ${prof.name} (slug: ${prof.slug})`);
        });
      }
    }

    // Verificar serviços existentes
    console.log('\n2. Verificando serviços existentes...');
    const { data: services, error: servicesError } = await supabase
      .from('services')
      .select('*')
      .limit(5);
    
    if (servicesError) {
      console.log('❌ Erro ao buscar serviços:', servicesError);
    } else {
      console.log(`✅ Encontrados ${services?.length || 0} serviços`);
      if (services && services.length > 0) {
        services.forEach(service => {
          console.log(`   - ${service.name} (${service.duration} min, R$ ${service.price})`);
        });
      }
    }

    // Verificar slots de disponibilidade
    console.log('\n3. Verificando slots de disponibilidade...');
    const { data: slots, error: slotsError } = await supabase
      .from('availability_slots')
      .select('*')
      .limit(5);
    
    if (slotsError) {
      console.log('❌ Erro ao buscar slots:', slotsError);
    } else {
      console.log(`✅ Encontrados ${slots?.length || 0} slots de disponibilidade`);
      if (slots && slots.length > 0) {
        slots.forEach(slot => {
          console.log(`   - Dia ${slot.day_of_week}: ${slot.start_time} - ${slot.end_time}`);
        });
      }
    }

    // Verificar agendamentos existentes
    console.log('\n4. Verificando agendamentos existentes...');
    const { data: appointments, error: appointmentsError } = await supabase
      .from('appointments')
      .select('*')
      .limit(5);
    
    if (appointmentsError) {
      console.log('❌ Erro ao buscar agendamentos:', appointmentsError);
    } else {
      console.log(`✅ Encontrados ${appointments?.length || 0} agendamentos`);
      if (appointments && appointments.length > 0) {
        appointments.forEach(apt => {
          console.log(`   - ${apt.client_name}: ${apt.appointment_date} ${apt.appointment_time}`);
        });
      }
    }

    // Sugerir URLs de teste baseadas nos dados existentes
    console.log('\n🔗 URLs de teste disponíveis:');
    if (professionals && professionals.length > 0) {
      professionals.forEach(prof => {
        console.log(`   - http://localhost:5174/booking/${prof.slug}`);
      });
    } else {
      console.log('   - Nenhum profissional encontrado. Você pode testar criando um profissional primeiro.');
    }

    console.log('\n📋 Resumo:');
    console.log(`   - Profissionais: ${professionals?.length || 0}`);
    console.log(`   - Serviços: ${services?.length || 0}`);
    console.log(`   - Slots: ${slots?.length || 0}`);
    console.log(`   - Agendamentos: ${appointments?.length || 0}`);
    
    if (professionals && professionals.length > 0 && services && services.length > 0 && slots && slots.length > 0) {
      console.log('\n✅ Sistema pronto para teste! Acesse uma das URLs acima.');
    } else {
      console.log('\n⚠️  Sistema precisa de dados básicos para funcionar.');
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

testExistingData();