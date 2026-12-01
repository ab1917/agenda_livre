const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function checkFunctionsDetailed() {
  console.log('🔍 Verificação detalhada das funções...\n');
  
  // 1. Testar calculate_next_billing_date (sabemos que funciona)
  console.log('1. Testando calculate_next_billing_date...');
  try {
    const { data, error } = await supabase.rpc('calculate_next_billing_date', {
      last_payment_date: '2025-01-31T10:00:00Z',
      billing_period: 'monthly'
    });
    
    if (error) {
      console.log('   ❌ Erro:', error.message);
    } else {
      console.log('   ✅ Funciona! Resultado:', data);
    }
  } catch (error) {
    console.log('   ❌ Erro inesperado:', error.message);
  }
  
  // 2. Testar register_stripe_payment
  console.log('\n2. Testando register_stripe_payment...');
  try {
    // Buscar um usuário real da plan_limits para teste
    const { data: users } = await supabase
      .from('plan_limits')
      .select('user_id')
      .limit(1);
    
    if (users && users.length > 0) {
      const testUserId = users[0].user_id;
      console.log('   Usando usuário de teste:', testUserId);
      
      const { data, error } = await supabase.rpc('register_stripe_payment', {
        p_user_id: testUserId,
        p_stripe_payment_intent_id: 'test_' + Date.now(),
        p_amount_cents: 2990,
        p_status: 'succeeded',
        p_plan_name: 'Plano Teste',
        p_payment_date: '2025-02-01T10:00:00Z',
        p_billing_period: 'monthly'
      });
      
      if (error) {
        console.log('   ❌ Erro:', error.message);
      } else {
        console.log('   ✅ Funciona! Payment ID:', data);
      }
    } else {
      console.log('   ⚠️ Nenhum usuário encontrado para teste');
    }
  } catch (error) {
    console.log('   ❌ Erro inesperado:', error.message);
  }
  
  // 3. Testar get_last_stripe_payment
  console.log('\n3. Testando get_last_stripe_payment...');
  try {
    const { data: users } = await supabase
      .from('plan_limits')
      .select('user_id')
      .limit(1);
    
    if (users && users.length > 0) {
      const testUserId = users[0].user_id;
      
      const { data, error } = await supabase.rpc('get_last_stripe_payment', {
        p_user_id: testUserId
      });
      
      if (error) {
        console.log('   ❌ Erro:', error.message);
      } else {
        console.log('   ✅ Funciona! Dados:', data);
      }
    }
  } catch (error) {
    console.log('   ❌ Erro inesperado:', error.message);
  }
  
  // 4. Testar get_user_payment_history
  console.log('\n4. Testando get_user_payment_history...');
  try {
    const { data: users } = await supabase
      .from('plan_limits')
      .select('user_id')
      .limit(1);
    
    if (users && users.length > 0) {
      const testUserId = users[0].user_id;
      
      const { data, error } = await supabase.rpc('get_user_payment_history', {
        p_user_id: testUserId,
        p_limit: 10
      });
      
      if (error) {
        console.log('   ❌ Erro:', error.message);
      } else {
        console.log('   ✅ Funciona! Registros encontrados:', data?.length || 0);
      }
    }
  } catch (error) {
    console.log('   ❌ Erro inesperado:', error.message);
  }
  
  console.log('\n📋 Verificação concluída!');
}

checkFunctionsDetailed().catch(console.error);