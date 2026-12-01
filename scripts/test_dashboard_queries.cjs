const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Credenciais do Supabase não encontradas');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function testDashboardData(userId) {
  console.log(`🔍 Testando dados para usuário: ${userId}`);

  // 1. Testar RPC get_unified_dashboard_metrics
  console.log('\n1. Testando RPC get_unified_dashboard_metrics...');
  const { data: rpcData, error: rpcError } = await supabase.rpc('get_unified_dashboard_metrics', { p_user_id: userId });
  if (rpcError) {
    console.log('❌ Erro na RPC:', rpcError.message);
  } else {
    console.log('✅ RPC funcionou:', JSON.stringify(rpcData, null, 2));
  }

  // 2. Testar tabela plan_limits
  console.log('\n2. Testando tabela plan_limits...');
  const { data: planLimits, error: planError } = await supabase
    .from('plan_limits')
    .select('*')
    .eq('user_id', userId)
    .limit(1);
    
  if (planError) {
    console.log('❌ Erro plan_limits:', planError.message);
  } else {
    console.log('✅ plan_limits:', planLimits);
  }

  // 3. Testar tabela subscriptions
  console.log('\n3. Testando tabela subscriptions...');
  const { data: subData, error: subError } = await supabase
    .from('subscriptions')
    .select('*, plans(id, code, name, price)')
    .eq('user_id', userId)
    .limit(1);
    
  if (subError) {
    console.log('❌ Erro subscriptions:', subError.message);
  } else {
    console.log('✅ subscriptions:', subData);
  }

  // 4. Testar tabela professionals
  console.log('\n4. Testando tabela professionals...');
  const { data: profData, error: profError } = await supabase
    .from('professionals')
    .select('*')
    .eq('user_id', userId)
    .single();
    
  if (profError) {
    console.log('❌ Erro professionals:', profError.message);
  } else {
    console.log('✅ professional:', profData);
    
    // 5. Se tiver professional, testar appointments
    if (profData) {
      console.log('\n5. Testando appointments...');
      const { data: appData, error: appError } = await supabase
        .from('appointments')
        .select('id')
        .eq('professional_id', profData.id)
        .limit(5);
        
      if (appError) {
        console.log('❌ Erro appointments:', appError.message);
      } else {
        console.log(`✅ appointments: ${appData.length} encontrados`);
      }
    }
  }
}

// Usar um ID de usuário que sabemos existir (do log anterior ou input do usuário)
// Do log anterior, vi um professional_id: 87aebc36-62b9-4481-bb3b-4b997b8149b2
// Preciso do user_id correspondente. Vou buscar pelo professional_id.

async function run() {
  const professionalId = '87aebc36-62b9-4481-bb3b-4b997b8149b2';
  
  const { data: prof } = await supabase
    .from('professionals')
    .select('user_id')
    .eq('id', professionalId)
    .single();
    
  if (prof && prof.user_id) {
    await testDashboardData(prof.user_id);
  } else {
    console.log('Usuário não encontrado para o professional_id dado. Tentando buscar qualquer usuário.');
    const { data: anyUser } = await supabase.from('professionals').select('user_id').limit(1).single();
    if (anyUser) {
        await testDashboardData(anyUser.user_id);
    }
  }
}

run();
