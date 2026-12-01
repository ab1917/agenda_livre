const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Configuração do Supabase com service role key
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ Variáveis de ambiente não encontradas!');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function checkAppointmentsTable() {
  console.log('🔍 Verificando estrutura da tabela appointments...');
  
  try {
    // Verificar estrutura da tabela appointments
    const { data: appointments, error: aptError } = await supabase
      .from('appointments')
      .select('*')
      .limit(1);
    
    if (aptError) {
      console.log('❌ Erro ao acessar appointments:', aptError.message);
    } else {
      if (appointments && appointments.length > 0) {
        console.log('✅ Campos disponíveis na tabela appointments:');
        Object.keys(appointments[0]).forEach(key => {
          const value = appointments[0][key];
          const type = typeof value;
          console.log(`   - ${key}: ${type} (${value})`);
        });
      } else {
        console.log('⚠️ Nenhum registro encontrado na tabela appointments');
        
        // Tentar obter informações do schema
        console.log('\n🔍 Tentando obter informações do schema...');
        const { data: schemaInfo, error: schemaError } = await supabase
          .rpc('get_table_columns', { table_name: 'appointments' })
          .select();
          
        if (schemaError) {
          console.log('❌ Erro ao obter schema:', schemaError.message);
        } else {
          console.log('✅ Schema da tabela appointments:', schemaInfo);
        }
      }
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

checkAppointmentsTable();