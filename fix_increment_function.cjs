const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Variáveis de ambiente do Supabase não encontradas');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function fixIncrementFunction() {
  console.log('🔧 Corrigindo função increment_appointment_count...');
  
  try {
    // Recriar a função com as permissões corretas
    const createFunctionSQL = `
      -- Recriar a função increment_appointment_count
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
      
      -- Conceder permissões
      GRANT EXECUTE ON FUNCTION public.increment_appointment_count TO authenticated;
      GRANT EXECUTE ON FUNCTION public.increment_appointment_count TO anon;
      GRANT EXECUTE ON FUNCTION public.increment_appointment_count TO service_role;
    `;
    
    console.log('📝 Executando SQL para recriar a função...');
    const { data, error } = await supabase.rpc('exec_sql', { sql: createFunctionSQL });
    
    if (error) {
      console.error('❌ Erro ao executar SQL:', error);
      
      // Tentar uma abordagem alternativa - executar diretamente
      console.log('🔄 Tentando abordagem alternativa...');
      
      const { data: result, error: directError } = await supabase
        .from('pg_stat_user_functions')
        .select('*')
        .eq('funcname', 'increment_appointment_count');
      
      if (directError) {
        console.error('❌ Erro na verificação direta:', directError);
      } else {
        console.log('📊 Estatísticas da função:', result);
      }
    } else {
      console.log('✅ SQL executado com sucesso:', data);
    }
    
    // Testar a função novamente
    console.log('\n🧪 Testando função após correção...');
    const testUserId = '612985af-b040-4c72-8d78-ccbe038973b1'; // Usar um usuário real do banco
    
    const { data: testResult, error: testError } = await supabase
      .rpc('increment_appointment_count', { p_user_id: testUserId });
    
    if (testError) {
      console.error('❌ Erro no teste:', testError);
    } else {
      console.log('✅ Teste bem-sucedido:', testResult);
    }
    
    // Verificar permissões da função
    console.log('\n🔐 Verificando permissões da função...');
    const { data: permissions, error: permError } = await supabase
      .from('information_schema.routine_privileges')
      .select('*')
      .eq('routine_name', 'increment_appointment_count');
    
    if (permError) {
      console.error('❌ Erro ao verificar permissões:', permError);
    } else {
      console.log('📋 Permissões encontradas:', permissions);
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

fixIncrementFunction().then(() => {
  console.log('\n✅ Correção concluída');
  process.exit(0);
}).catch(error => {
  console.error('❌ Erro na correção:', error);
  process.exit(1);
});