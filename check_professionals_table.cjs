const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkProfessionalsTable() {
  console.log('🔍 Verificando tabela professionals...');

  try {
    // 1. Buscar todos os profissionais
    console.log('1️⃣ Buscando profissionais...');
    const { data: professionals, error: profError } = await supabase
      .from('professionals')
      .select('id, name, slug')
      .limit(10);

    if (profError) {
      console.log('⚠️ Erro ao buscar profissionais:', profError.message);
      return;
    }

    console.log('📋 Profissionais encontrados:');
    professionals.forEach(prof => {
      console.log(`  - ${prof.name} (${prof.slug}) - ID: ${prof.id}`);
    });

    // 2. Buscar especificamente o SafertyBr79
    console.log('\n2️⃣ Buscando SafertyBr79...');
    const { data: saferty, error: safertyError } = await supabase
      .from('professionals')
      .select('*')
      .or('slug.eq.safetybr79,name.ilike.%saferty%,name.ilike.%safety%');

    if (safertyError) {
      console.log('⚠️ Erro ao buscar SafertyBr79:', safertyError.message);
    } else if (saferty && saferty.length > 0) {
      console.log('✅ SafertyBr79 encontrado:');
      saferty.forEach(prof => {
        console.log(`  - Nome: ${prof.name}`);
        console.log(`  - Slug: ${prof.slug}`);
        console.log(`  - ID: ${prof.id}`);
      });

      // 3. Buscar serviços deste profissional
      const professionalId = saferty[0].id;
      console.log('\n3️⃣ Buscando serviços do profissional...');
      const { data: services, error: servicesError } = await supabase
        .from('services')
        .select('id, name, price')
        .eq('professional_id', professionalId);

      if (servicesError) {
        console.log('⚠️ Erro ao buscar serviços:', servicesError.message);
      } else {
        console.log('📋 Serviços encontrados:');
        services.forEach(service => {
          console.log(`  - ${service.name} - R$ ${service.price} - ID: ${service.id}`);
        });

        // 4. Testar criação de agendamento com dados corretos
        if (services.length > 0) {
          console.log('\n4️⃣ Testando criação de agendamento...');
          const testAppointment = {
            professional_id: professionalId,
            service_id: services[0].id,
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
            console.log('📋 Código:', createError.code);
            console.log('📋 Detalhes:', createError.details);
          } else {
            console.log('✅ Agendamento teste criado com sucesso!');
            console.log('📋 ID:', newAppointment.id);
            
            // Limpar o teste
            await supabase
              .from('appointments')
              .delete()
              .eq('id', newAppointment.id);
            
            console.log('🧹 Agendamento teste removido');
          }
        }
      }
    } else {
      console.log('⚠️ SafertyBr79 não encontrado');
    }

    console.log('\n🎉 Verificação concluída!');

  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

checkProfessionalsTable();