const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Variáveis de ambiente do Supabase não encontradas');
  console.log('SUPABASE_URL:', supabaseUrl ? '✓' : '✗');
  console.log('SUPABASE_SERVICE_ROLE_KEY:', supabaseKey ? '✓' : '✗');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkFunction() {
  try {
    console.log('🔍 Verificando se a função get_user_plan_limits existe...');
    
    // Primeiro, vamos verificar se a função existe no banco
    const { data: functions, error: funcError } = await supabase
      .from('pg_proc')
      .select('proname, prosrc')
      .eq('proname', 'get_user_plan_limits');
    
    if (funcError) {
      console.log('⚠️ Não foi possível consultar pg_proc diretamente, tentando outra abordagem...');
    } else {
      console.log('📋 Funções encontradas:', functions);
    }
    
    // Vamos tentar executar a função com um user_id válido
    console.log('\n🧪 Testando execução da função...');
    
    // Primeiro, vamos pegar um user_id válido
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select('id')
      .limit(1);
    
    if (usersError) {
      console.error('❌ Erro ao buscar usuários:', usersError);
      return;
    }
    
    if (!users || users.length === 0) {
      console.log('⚠️ Nenhum usuário encontrado na tabela users');
      return;
    }
    
    const testUserId = users[0].id;
    console.log('👤 Testando com user_id:', testUserId);
    
    // Tentar executar a função
    const { data: result, error: rpcError } = await supabase
      .rpc('get_user_plan_limits', { p_user_id: testUserId });
    
    if (rpcError) {
      console.error('❌ Erro ao executar get_user_plan_limits:', rpcError);
      console.log('Código do erro:', rpcError.code);
      console.log('Mensagem:', rpcError.message);
      console.log('Detalhes:', rpcError.details);
    } else {
      console.log('✅ Função executada com sucesso!');
      console.log('📊 Resultado:', JSON.stringify(result, null, 2));
      
      if (result) {
        console.log('\n📋 Campos retornados pela função:');
        Object.keys(result).forEach(key => {
          console.log(`  - ${key}: ${typeof result[key]} = ${result[key]}`);
        });
      }
    }
    
    // Vamos também verificar a estrutura da tabela plan_limits
    console.log('\n🔍 Verificando estrutura da tabela plan_limits...');
    const { data: planLimits, error: planError } = await supabase
      .from('plan_limits')
      .select('*')
      .eq('user_id', testUserId)
      .limit(1);
    
    if (planError) {
      console.error('❌ Erro ao consultar plan_limits:', planError);
    } else {
      console.log('📊 Dados da tabela plan_limits:');
      console.log(JSON.stringify(planLimits, null, 2));
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

checkFunction();