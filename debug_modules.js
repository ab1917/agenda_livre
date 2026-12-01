const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Variáveis de ambiente do Supabase não encontradas');
  console.log('VITE_SUPABASE_URL:', supabaseUrl ? 'Configurada' : 'NÃO CONFIGURADA');
  console.log('VITE_SUPABASE_ANON_KEY:', supabaseKey ? 'Configurada' : 'NÃO CONFIGURADA');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function debugModules() {
  console.log('🔍 Verificando conexão com Supabase...');
  
  try {
    // Testar conexão básica
    const { data, error } = await supabase.from('professionals').select('count').limit(1);
    
    if (error) {
      console.error('❌ Erro na conexão com Supabase:', error.message);
      return;
    }
    
    console.log('✅ Conexão com Supabase funcionando');
    
    // Verificar se há usuários
    const { data: users, error: usersError } = await supabase.auth.admin.listUsers();
    
    if (usersError) {
      console.log('⚠️ Não foi possível listar usuários (normal para chave anônima)');
    } else {
      console.log('👥 Usuários encontrados:', users?.users?.length || 0);
    }
    
    // Verificar tabelas principais
    const tables = ['professionals', 'services', 'appointments', 'whatsapp_configs'];
    
    for (const table of tables) {
      try {
        const { count, error } = await supabase
          .from(table)
          .select('*', { count: 'exact', head: true });
          
        if (error) {
          console.log(`❌ Erro na tabela ${table}:`, error.message);
        } else {
          console.log(`✅ Tabela ${table}: ${count} registros`);
        }
      } catch (err) {
        console.log(`❌ Erro ao verificar tabela ${table}:`, err.message);
      }
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error.message);
  }
}

debugModules();