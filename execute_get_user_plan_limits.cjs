#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
require('dotenv').config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function executeSQL() {
  console.log('🔧 Criando função get_user_plan_limits...\n');
  
  try {
    // Ler o arquivo SQL
    const sqlContent = fs.readFileSync('create_get_user_plan_limits_only.sql', 'utf8');
    
    // Executar o SQL
    const { data, error } = await supabase.rpc('exec_sql', { sql: sqlContent });
    
    if (error) {
      console.error('❌ Erro ao executar SQL:', error);
      
      // Tentar método alternativo - executar via query
      console.log('\n🔄 Tentando método alternativo...');
      
      const { data: queryData, error: queryError } = await supabase
        .from('information_schema.routines')
        .select('routine_name')
        .eq('routine_name', 'get_user_plan_limits');
        
      if (queryError) {
        console.error('❌ Erro na consulta:', queryError);
      } else {
        console.log('📋 Funções existentes:', queryData);
      }
      
    } else {
      console.log('✅ SQL executado com sucesso!');
      console.log('📋 Resultado:', data);
    }
    
    // Testar a função
    console.log('\n🧪 Testando função get_user_plan_limits...');
    
    const { data: testData, error: testError } = await supabase
      .rpc('get_user_plan_limits', { p_user_id: '00000000-0000-0000-0000-000000000000' });
    
    if (testError) {
      console.error('❌ Erro ao testar função:', testError);
    } else {
      console.log('✅ Função funciona corretamente!');
      console.log('📋 Resultado do teste:', testData);
    }
    
  } catch (err) {
    console.error('❌ Erro geral:', err);
  }
}

executeSQL();