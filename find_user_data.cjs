const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const USER_ID = 'cfa132bd-c693-44ab-9ea0-f9bcb715cdcd';

async function findUserData() {
  console.log('🔍 Procurando dados do usuário:', USER_ID);
  
  try {
    // Buscar em users sem single()
    const { data: usersData, error: usersError } = await supabase
      .from('users')
      .select('*')
      .eq('id', USER_ID);
    
    console.log('\n👤 BUSCA EM USERS:');
    console.log('Dados encontrados:', usersData?.length || 0);
    if (usersData && usersData.length > 0) {
      usersData.forEach(user => {
        console.log('- ID:', user.id);
        console.log('- Email:', user.email);
        console.log('- Nome:', user.full_name);
      });
    }
    
    // Buscar em professionals por user_id
    const { data: profData, error: profError } = await supabase
      .from('professionals')
      .select('*')
      .eq('user_id', USER_ID);
    
    console.log('\n👨‍💼 BUSCA EM PROFESSIONALS (por user_id):');
    console.log('Dados encontrados:', profData?.length || 0);
    if (profData && profData.length > 0) {
      profData.forEach(prof => {
        console.log('- ID:', prof.id);
        console.log('- User ID:', prof.user_id);
        console.log('- Nome:', prof.name);
      });
    }
    
    // Buscar em professionals por id
    const { data: profByIdData, error: profByIdError } = await supabase
      .from('professionals')
      .select('*')
      .eq('id', USER_ID);
    
    console.log('\n👨‍💼 BUSCA EM PROFESSIONALS (por id):');
    console.log('Dados encontrados:', profByIdData?.length || 0);
    if (profByIdData && profByIdData.length > 0) {
      profByIdData.forEach(prof => {
        console.log('- ID:', prof.id);
        console.log('- User ID:', prof.user_id);
        console.log('- Nome:', prof.name);
        console.log('- Email:', prof.email);
      });
    }
    
    // Buscar agendamentos por professional_id
    const { data: appointmentsData, error: appointmentsError } = await supabase
      .from('appointments')
      .select('*')
      .eq('professional_id', USER_ID)
      .limit(5);
    
    console.log('\n📅 BUSCA EM APPOINTMENTS:');
    console.log('Agendamentos encontrados:', appointmentsData?.length || 0);
    if (appointmentsData && appointmentsData.length > 0) {
      appointmentsData.forEach(apt => {
        console.log('- ID:', apt.id);
        console.log('- Professional ID:', apt.professional_id);
        console.log('- Cliente:', apt.client_name);
        console.log('- Data:', apt.appointment_date);
      });
    }
    
    // Buscar em plan_limits
    const { data: planLimitsData, error: planLimitsError } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', USER_ID);
    
    console.log('\n📊 BUSCA EM PLAN_LIMITS:');
    console.log('Registros encontrados:', planLimitsData?.length || 0);
    
  } catch (error) {
    console.error('❌ Erro:', error);
  }
}

findUserData();