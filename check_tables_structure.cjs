const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkTablesStructure() {
  try {
    console.log('🔍 Verificando estrutura das tabelas...');
    
    // Verificar tabela professionals
    console.log('\n📋 Tabela professionals:');
    const { data: professionals, error: profError } = await supabase
      .from('professionals')
      .select('*')
      .limit(3);
    
    if (profError) {
      console.error('❌ Erro ao buscar professionals:', profError);
    } else {
      console.log(`👥 Professionals encontrados: ${professionals?.length || 0}`);
      if (professionals && professionals.length > 0) {
        console.log('📝 Estrutura do primeiro registro:');
        console.log(Object.keys(professionals[0]));
        console.log('📝 Primeiro registro:');
        console.log(JSON.stringify(professionals[0], null, 2));
      }
    }
    
    // Verificar tabela automation_logs
    console.log('\n📋 Tabela automation_logs:');
    const { data: logs, error: logsError } = await supabase
      .from('automation_logs')
      .select('*')
      .limit(3);
    
    if (logsError) {
      console.error('❌ Erro ao buscar automation_logs:', logsError);
    } else {
      console.log(`📊 Logs encontrados: ${logs?.length || 0}`);
      if (logs && logs.length > 0) {
        console.log('📝 Estrutura do primeiro registro:');
        console.log(Object.keys(logs[0]));
      } else {
        console.log('📝 Tabela automation_logs está vazia');
      }
    }
    
    // Verificar outras tabelas relacionadas que podem ter dados de atividades
    console.log('\n📋 Verificando outras tabelas...');
    
    const tablesToCheck = [
      'appointments',
      'whatsapp_connection', 
      'whatsapp_configs',
      'reminder_settings'
    ];
    
    for (const tableName of tablesToCheck) {
      try {
        const { data, error } = await supabase
          .from(tableName)
          .select('*')
          .limit(1);
        
        if (error) {
          console.log(`❌ ${tableName}: ${error.message}`);
        } else {
          console.log(`✅ ${tableName}: ${data?.length || 0} registros`);
          if (data && data.length > 0) {
            console.log(`   Colunas: ${Object.keys(data[0]).join(', ')}`);
          }
        }
      } catch (err) {
        console.log(`❌ ${tableName}: ${err.message}`);
      }
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

checkTablesStructure();