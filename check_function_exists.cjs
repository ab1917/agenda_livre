#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function checkFunction() {
  console.log('🔍 Verificando se a função get_user_plan_limits existe...\n');
  
  try {
    // Tentar chamar a função
    const { data, error } = await supabase
      .rpc('get_user_plan_limits', { p_user_id: '00000000-0000-0000-0000-000000000000' });
    
    if (error) {
      console.log('❌ Função get_user_plan_limits NÃO existe ou tem erro:');
      console.log('   Erro:', error.message);
      console.log('   Código:', error.code);
      
      if (error.message.includes('could not find function')) {
        console.log('\n🔧 SOLUÇÃO: A função precisa ser criada no banco de dados');
        console.log('   Execute o arquivo: create_payment_functions_final.sql');
      }
    } else {
      console.log('✅ Função get_user_plan_limits existe e funciona!');
      console.log('   Resultado:', data);
      
      console.log('\n🔧 SOLUÇÃO: Limpar cache e rebuild da aplicação');
      console.log('   1. rm -rf public/assets/*');
      console.log('   2. npm run build');
    }
    
  } catch (err) {
    console.error('❌ Erro ao verificar função:', err);
  }
}

checkFunction();