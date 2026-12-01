const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function debugAppointments() {
  try {
    console.log('🔍 Verificando dados de agendamentos...');
    
    // Buscar todos os agendamentos
    const { data: appointments, error, count } = await supabase
      .from('appointments')
      .select('*', { count: 'exact' })
      .limit(10);
    
    if (error) {
      console.error('❌ Erro ao buscar agendamentos:', error);
      return;
    }
    
    console.log(`📊 Total de agendamentos encontrados: ${count}`);
    
    if (appointments && appointments.length > 0) {
      console.log('\n📅 Primeiros agendamentos:');
      appointments.forEach((apt, index) => {
        console.log(`${index + 1}. ${apt.client_name} - ${apt.appointment_date} - R$ ${apt.total_price || apt.final_price || 0}`);
      });
      
      // Verificar agendamentos do ano atual
      const currentYear = new Date().getFullYear();
      const { data: currentYearAppointments, count: currentYearCount } = await supabase
        .from('appointments')
        .select('*', { count: 'exact' })
        .gte('appointment_date', `${currentYear}-01-01`)
        .lte('appointment_date', `${currentYear}-12-31`);
      
      console.log(`\n📈 Agendamentos de ${currentYear}: ${currentYearCount}`);
      
      if (currentYearAppointments && currentYearAppointments.length > 0) {
        // Processar dados mensais
        const monthlyRevenue = new Array(12).fill(0);
        const monthlyAppointments = new Array(12).fill(0);
        
        currentYearAppointments.forEach(apt => {
          const aptDate = new Date(apt.appointment_date);
          const month = aptDate.getMonth();
          monthlyRevenue[month] += apt.total_price || apt.final_price || 0;
          monthlyAppointments[month] += 1;
        });
        
        console.log('\n📊 Dados mensais:');
        console.log('Receita por mês:', monthlyRevenue);
        console.log('Agendamentos por mês:', monthlyAppointments);
      }
    } else {
      console.log('❌ Nenhum agendamento encontrado no banco de dados');
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

debugAppointments();