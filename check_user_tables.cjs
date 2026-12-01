const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const USER_ID = 'cfa132bd-c693-44ab-9ea0-f9bcb715cdcd';

async function checkUserTables() {
  console.log('🔍 Verificando tabelas disponíveis para o usuário:', USER_ID);
  
  try {
    // Verificar tabela users
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('id', USER_ID)
      .single();
    
    if (!userError && userData) {
      console.log('\n👤 USUÁRIO ENCONTRADO:');
      console.log('ID:', userData.id);
      console.log('Email:', userData.email);
      console.log('Nome:', userData.full_name);
      console.log('Criado em:', userData.created_at);
    } else {
      console.log('❌ Usuário não encontrado na tabela users:', userError?.message);
    }
    
    // Verificar professionals
    const { data: professionalData, error: profError } = await supabase
      .from('professionals')
      .select('*')
      .eq('user_id', USER_ID);
    
    console.log('\n👨‍💼 DADOS PROFISSIONAIS:');
    if (professionalData && professionalData.length > 0) {
      professionalData.forEach(prof => {
        console.log('ID Profissional:', prof.id);
        console.log('Nome:', prof.name);
        console.log('Email:', prof.email);
      });
    } else {
      console.log('❌ Nenhum dado profissional encontrado');
    }
    
    // Verificar subscriptions
    const { data: subscriptionData, error: subError } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', USER_ID);
    
    console.log('\n💳 ASSINATURAS:');
    if (subscriptionData && subscriptionData.length > 0) {
      subscriptionData.forEach(sub => {
        console.log('Status:', sub.status);
        console.log('Plano:', sub.plan_id);
        console.log('Período:', sub.current_period_start, 'até', sub.current_period_end);
      });
    } else {
      console.log('❌ Nenhuma assinatura encontrada');
    }
    
    // Verificar plan_limits
    const { data: planLimitsData, error: planError } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', USER_ID);
    
    console.log('\n📊 PLAN LIMITS:');
    if (planLimitsData && planLimitsData.length > 0) {
      console.log('Encontrados:', planLimitsData.length, 'registros');
    } else {
      console.log('❌ Nenhum plan_limits encontrado');
    }
    
  } catch (error) {
    console.error('❌ Erro:', error);
  }
}

checkUserTables();