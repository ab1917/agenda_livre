const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Credenciais do Supabase não encontradas');
  process.exit(1);
}

// Cliente público (como o frontend usa)
const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testUserAccess() {
  console.log('🔐 Tentando autenticar usuário de teste...');
  
  const email = process.env.TEST_USER_EMAIL || 'teste@agendalivre.com';
  const password = process.env.TEST_USER_PASSWORD || 'TesteAgendaLivre2024!';
  
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email,
    password
  });
  
  if (authError) {
    console.error('❌ Erro na autenticação:', authError.message);
    return;
  }
  
  console.log('✅ Autenticado com sucesso. User ID:', authData.user.id);
  const userId = authData.user.id;
  
  // Agora tentar acessar as tabelas como esse usuário
  
  // 1. Testar RPC get_unified_dashboard_metrics
  console.log('\n1. Testando RPC get_unified_dashboard_metrics (RLS)...');
  const { data: rpcData, error: rpcError } = await supabase.rpc('get_unified_dashboard_metrics', { p_user_id: userId });
  if (rpcError) {
    console.log('❌ Erro na RPC:', rpcError.message);
  } else {
    console.log('✅ RPC funcionou');
  }

  // 2. Testar tabela plan_limits
  console.log('\n2. Testando tabela plan_limits (RLS)...');
  const { data: planLimits, error: planError } = await supabase
    .from('plan_limits')
    .select('*')
    .eq('user_id', userId)
    .limit(1);
    
  if (planError) {
    console.log('❌ Erro plan_limits:', planError.message);
  } else {
    console.log('✅ plan_limits:', planLimits ? 'Acesso OK' : 'Vazio (mas sem erro)');
  }
  
  // 3. Testar tabela professionals
  console.log('\n3. Testando tabela professionals (RLS)...');
  const { data: profData, error: profError } = await supabase
    .from('professionals')
    .select('*')
    .eq('user_id', userId)
    .single();
    
  if (profError) {
    console.log('❌ Erro professionals:', profError.message);
  } else {
    console.log('✅ professionals:', profData ? 'Acesso OK' : 'Vazio');
  }
}

testUserAccess();
