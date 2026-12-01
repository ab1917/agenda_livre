const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function createTestAppointments() {
  try {
    console.log('🔍 Criando agendamentos de teste...');
    
    // Buscar todos os profissionais exceto o SafertyBr79 que já tem dados
    const { data: professionals, error: profError } = await supabase
      .from('professionals')
      .select('id, name')
      .neq('id', '87aebc36-62b9-4481-bb3b-4b997b8149b2')
      .limit(5);
    
    if (profError) {
      console.error('❌ Erro ao buscar profissionais:', profError);
      return;
    }
    
    console.log(`👥 Profissionais encontrados: ${professionals?.length || 0}`);
    
    if (professionals && professionals.length > 0) {
      // Criar agendamentos para cada profissional
      for (const prof of professionals) {
        console.log(`\n📋 Criando agendamentos para: ${prof.name}`);
        
        // Criar agendamentos para os últimos 6 meses
        const appointments = [];
        const currentDate = new Date();
        
        for (let monthOffset = 0; monthOffset < 6; monthOffset++) {
          const appointmentDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - monthOffset, 15);
          const dateString = appointmentDate.toISOString().split('T')[0];
          
          // Criar 2-5 agendamentos por mês
          const appointmentsPerMonth = Math.floor(Math.random() * 4) + 2;
          
          for (let i = 0; i < appointmentsPerMonth; i++) {
            const dayOffset = Math.floor(Math.random() * 28) + 1;
            const finalDate = new Date(appointmentDate.getFullYear(), appointmentDate.getMonth(), dayOffset);
            const finalDateString = finalDate.toISOString().split('T')[0];
            
            appointments.push({
              professional_id: prof.id,
              client_name: `Cliente ${i + 1} - ${monthOffset + 1}`,
              client_email: `cliente${i + 1}month${monthOffset + 1}@test.com`,
              client_phone: `11999${String(i).padStart(2, '0')}${String(monthOffset).padStart(2, '0')}${String(Math.floor(Math.random() * 100)).padStart(2, '0')}`,
              appointment_date: finalDateString,
              appointment_time: `${9 + i}:00:00`,
              total_price: Math.floor(Math.random() * 200) + 50, // Preço entre 50 e 250
              status: 'confirmed',
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            });
          }
        }
        
        // Inserir agendamentos
        const { data: insertedAppointments, error: insertError } = await supabase
          .from('appointments')
          .insert(appointments)
          .select();
        
        if (insertError) {
          console.error(`❌ Erro ao criar agendamentos para ${prof.name}:`, insertError);
        } else {
          console.log(`✅ Criados ${insertedAppointments?.length || 0} agendamentos para ${prof.name}`);
        }
      }
    }
    
    console.log('\n🎉 Processo concluído!');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

createTestAppointments();