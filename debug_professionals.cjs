const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function debugProfessionals() {
  try {
    console.log('🔍 Verificando profissionais e seus agendamentos...');
    
    // Buscar todos os profissionais
    const { data: professionals, error: profError } = await supabase
      .from('professionals')
      .select('id, name, user_id')
      .limit(10);
    
    if (profError) {
      console.error('❌ Erro ao buscar profissionais:', profError);
      return;
    }
    
    console.log(`👥 Total de profissionais: ${professionals?.length || 0}`);
    
    if (professionals && professionals.length > 0) {
      console.log('\n👤 Profissionais encontrados:');
      
      for (const prof of professionals) {
        console.log(`\n📋 ${prof.name} (ID: ${prof.id})`);
        
        // Buscar agendamentos para este profissional
        const { data: appointments, count } = await supabase
          .from('appointments')
          .select('*', { count: 'exact' })
          .eq('professional_id', prof.id)
          .limit(5);
        
        console.log(`   📅 Agendamentos: ${count || 0}`);
        
        if (appointments && appointments.length > 0) {
          appointments.forEach((apt, index) => {
            console.log(`   ${index + 1}. ${apt.client_name} - ${apt.appointment_date} - R$ ${apt.total_price || apt.final_price || 0}`);
          });
        }
      }
    }
    
    // Verificar agendamentos sem professional_id específico
    console.log('\n🔍 Verificando agendamentos por professional_id...');
    const { data: appointmentsByProf } = await supabase
      .from('appointments')
      .select('professional_id')
      .not('professional_id', 'is', null);
    
    if (appointmentsByProf) {
      const profIds = [...new Set(appointmentsByProf.map(apt => apt.professional_id))];
      console.log('Professional IDs com agendamentos:', profIds);
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

debugProfessionals();