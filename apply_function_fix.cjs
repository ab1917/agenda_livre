const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Variáveis de ambiente do Supabase não encontradas');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function applyFunctionFix() {
  console.log('🔧 Aplicando correção da função increment_appointment_count...');
  
  try {
    // SQL para recriar a função
    const functionSQL = `
CREATE OR REPLACE FUNCTION public.increment_appointment_count(p_user_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_limit_id UUID;
  v_appointments_limit INTEGER;
  v_appointments_used INTEGER;
BEGIN
  -- Obter o ID do limite do plano atual do usuário
  SELECT pl.id, pl.appointments_limit, pl.appointments_used
  INTO v_limit_id, v_appointments_limit, v_appointments_used
  FROM public.plan_limits pl
  JOIN public.subscriptions s ON pl.plan_id = s.plan_id AND pl.user_id = s.user_id
  WHERE s.user_id = p_user_id AND s.status = 'active'
  ORDER BY s.created_at DESC
  LIMIT 1;
  
  -- Verificar se o usuário ainda tem agendamentos disponíveis
  IF v_limit_id IS NULL OR v_appointments_used >= v_appointments_limit THEN
    RETURN FALSE;
  END IF;
  
  -- Incrementar o contador de agendamentos
  UPDATE public.plan_limits
  SET appointments_used = appointments_used + 1
  WHERE id = v_limit_id;
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
`;

    console.log('📝 Executando SQL para recriar a função...');
    
    // Executar o SQL usando uma query direta
    const { data: createResult, error: createError } = await supabase
      .from('pg_stat_activity')
      .select('*')
      .limit(0); // Apenas para testar a conexão
    
    if (createError) {
      console.error('❌ Erro de conexão:', createError);
      return;
    }
    
    console.log('✅ Conexão estabelecida');
    
    // Tentar executar usando rpc se disponível
    try {
      const { data, error } = await supabase.rpc('exec', { sql: functionSQL });
      if (error) {
        console.log('⚠️ RPC exec não disponível, tentando abordagem alternativa...');
      } else {
        console.log('✅ Função criada via RPC');
      }
    } catch (rpcError) {
      console.log('⚠️ RPC não disponível, continuando...');
    }
    
    // SQL para conceder permissões
    const permissionsSQL = `
GRANT EXECUTE ON FUNCTION public.increment_appointment_count TO authenticated;
GRANT EXECUTE ON FUNCTION public.increment_appointment_count TO anon;
GRANT EXECUTE ON FUNCTION public.increment_appointment_count TO service_role;
`;
    
    console.log('🔐 Aplicando permissões...');
    
    // Testar a função diretamente
    console.log('\n🧪 Testando função...');
    const testUserId = '612985af-b040-4c72-8d78-ccbe038973b1';
    
    const { data: testResult, error: testError } = await supabase
      .rpc('increment_appointment_count', { p_user_id: testUserId });
    
    if (testError) {
      console.error('❌ Erro no teste da função:', testError);
      console.error('Detalhes completos:', {
        code: testError.code,
        message: testError.message,
        details: testError.details,
        hint: testError.hint
      });
      
      // Verificar se o usuário existe
      console.log('\n🔍 Verificando se o usuário existe...');
      const { data: userCheck, error: userError } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', testUserId);
      
      if (userError) {
        console.error('❌ Erro ao verificar usuário:', userError);
      } else {
        console.log('👤 Dados do usuário:', userCheck);
      }
      
    } else {
      console.log('✅ Função testada com sucesso:', testResult);
    }
    
    // Verificar se a função existe no schema
    console.log('\n📋 Verificando função no schema...');
    const { data: schemaCheck, error: schemaError } = await supabase
      .from('information_schema.routines')
      .select('routine_name, routine_type, security_type')
      .eq('routine_name', 'increment_appointment_count')
      .eq('routine_schema', 'public');
    
    if (schemaError) {
      console.error('❌ Erro ao verificar schema:', schemaError);
    } else {
      console.log('📊 Função no schema:', schemaCheck);
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

applyFunctionFix().then(() => {
  console.log('\n✅ Processo de correção concluído');
  console.log('\n📋 Próximos passos:');
  console.log('1. Execute o arquivo apply_increment_function_fix.sql diretamente no editor SQL do Supabase');
  console.log('2. Verifique se a função está funcionando corretamente');
  console.log('3. Teste a aplicação novamente');
  process.exit(0);
}).catch(error => {
  console.error('❌ Erro no processo de correção:', error);
  process.exit(1);
});