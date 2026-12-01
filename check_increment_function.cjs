const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Variáveis de ambiente do Supabase não encontradas');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkIncrementFunction() {
  console.log('🔍 Verificando função increment_appointment_count...');
  
  try {
    // Verificar se a função existe
    const { data: functions, error: functionsError } = await supabase
      .from('pg_proc')
      .select('proname, prosrc')
      .eq('proname', 'increment_appointment_count');
    
    if (functionsError) {
      console.error('❌ Erro ao verificar funções:', functionsError);
    } else {
      console.log('📋 Funções encontradas:', functions);
    }
    
    // Tentar executar a função com um UUID de teste
    const testUserId = '00000000-0000-0000-0000-000000000000';
    console.log('\n🧪 Testando função increment_appointment_count...');
    
    const { data, error } = await supabase
      .rpc('increment_appointment_count', { p_user_id: testUserId });
    
    if (error) {
      console.error('❌ Erro ao executar função:', error);
      console.error('Detalhes:', {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint
      });
    } else {
      console.log('✅ Função executada com sucesso:', data);
    }
    
    // Verificar se existem tabelas relacionadas
    console.log('\n🔍 Verificando tabelas relacionadas...');
    
    const { data: planLimits, error: planLimitsError } = await supabase
      .from('plan_limits')
      .select('*')
      .limit(5);
    
    if (planLimitsError) {
      console.error('❌ Erro ao verificar plan_limits:', planLimitsError);
    } else {
      console.log('📊 Registros em plan_limits:', planLimits?.length || 0);
      if (planLimits && planLimits.length > 0) {
        console.log('Exemplo:', planLimits[0]);
      }
    }
    
    const { data: subscriptions, error: subscriptionsError } = await supabase
      .from('subscriptions')
      .select('*')
      .limit(5);
    
    if (subscriptionsError) {
      console.error('❌ Erro ao verificar subscriptions:', subscriptionsError);
    } else {
      console.log('📊 Registros em subscriptions:', subscriptions?.length || 0);
      if (subscriptions && subscriptions.length > 0) {
        console.log('Exemplo:', subscriptions[0]);
      }
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

checkIncrementFunction().then(() => {
  console.log('\n✅ Verificação concluída');
  process.exit(0);
}).catch(error => {
  console.error('❌ Erro na verificação:', error);
  process.exit(1);
});