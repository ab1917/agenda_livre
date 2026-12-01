const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ Variáveis de ambiente não encontradas');
  console.log('VITE_SUPABASE_URL:', !!supabaseUrl);
  console.log('SUPABASE_SERVICE_ROLE_KEY:', !!serviceRoleKey);
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function executeSQLFix() {
  console.log('🔧 Executando correções SQL de RLS...');
  
  const sqlCommands = [
    // 1. Desabilitar RLS temporariamente
    'ALTER TABLE whatsapp_configs DISABLE ROW LEVEL SECURITY;',
    'ALTER TABLE whatsapp_connection DISABLE ROW LEVEL SECURITY;',
    
    // 2. Remover políticas existentes
    'DROP POLICY IF EXISTS "Allow anon read access to whatsapp configs" ON whatsapp_configs;',
    'DROP POLICY IF EXISTS "Allow anon read access to whatsapp connections" ON whatsapp_connection;',
    'DROP POLICY IF EXISTS "Allow anon insert access to whatsapp configs" ON whatsapp_configs;',
    'DROP POLICY IF EXISTS "Allow anon insert access to whatsapp connections" ON whatsapp_connection;',
    'DROP POLICY IF EXISTS "Allow anon update access to whatsapp configs" ON whatsapp_configs;',
    'DROP POLICY IF EXISTS "Allow anon update access to whatsapp connections" ON whatsapp_connection;',
    
    // 3. Reabilitar RLS
    'ALTER TABLE whatsapp_configs ENABLE ROW LEVEL SECURITY;',
    'ALTER TABLE whatsapp_connection ENABLE ROW LEVEL SECURITY;',
    
    // 4. Criar políticas permissivas para anon
    `CREATE POLICY "Allow anon full access to whatsapp configs" 
     ON whatsapp_configs 
     FOR ALL 
     TO anon 
     USING (true) 
     WITH CHECK (true);`,
     
    `CREATE POLICY "Allow anon full access to whatsapp connections" 
     ON whatsapp_connection 
     FOR ALL 
     TO anon 
     USING (true) 
     WITH CHECK (true);`,
     
    // 5. Criar políticas para authenticated
    `CREATE POLICY "Allow authenticated users full access to whatsapp configs" 
     ON whatsapp_configs 
     FOR ALL 
     TO authenticated 
     USING (true) 
     WITH CHECK (true);`,
     
    `CREATE POLICY "Allow authenticated users full access to whatsapp connections" 
     ON whatsapp_connection 
     FOR ALL 
     TO authenticated 
     USING (true) 
     WITH CHECK (true);`
  ];
  
  for (let i = 0; i < sqlCommands.length; i++) {
    const sql = sqlCommands[i];
    console.log(`\n📝 Executando comando ${i + 1}/${sqlCommands.length}:`);
    console.log(sql.substring(0, 80) + '...');
    
    try {
      const { data, error } = await supabase.rpc('exec_sql', { sql });
      
      if (error) {
        console.log(`⚠️ Erro (pode ser esperado): ${error.message}`);
      } else {
        console.log('✅ Comando executado com sucesso');
      }
    } catch (err) {
      console.log(`⚠️ Erro de execução: ${err.message}`);
    }
  }
  
  console.log('\n🔍 Verificando políticas criadas...');
  try {
    const { data: policies, error } = await supabase
      .from('pg_policies')
      .select('*')
      .in('tablename', ['whatsapp_configs', 'whatsapp_connection']);
      
    if (error) {
      console.log('⚠️ Não foi possível verificar políticas:', error.message);
    } else {
      console.log('📋 Políticas encontradas:', policies?.length || 0);
      policies?.forEach(policy => {
        console.log(`  - ${policy.tablename}: ${policy.policyname}`);
      });
    }
  } catch (err) {
    console.log('⚠️ Erro ao verificar políticas:', err.message);
  }
  
  console.log('\n🧪 Testando acesso com anon key...');
  const anonSupabase = createClient(supabaseUrl, process.env.VITE_SUPABASE_ANON_KEY);
  
  try {
    const { data: configs, error: configError } = await anonSupabase
      .from('whatsapp_configs')
      .select('*')
      .limit(1);
      
    if (configError) {
      console.log('❌ Erro ao acessar whatsapp_configs:', configError.message);
    } else {
      console.log(`✅ whatsapp_configs acessível: ${configs?.length || 0} registros`);
    }
  } catch (err) {
    console.log('❌ Erro de acesso:', err.message);
  }
  
  try {
    const { data: connections, error: connError } = await anonSupabase
      .from('whatsapp_connection')
      .select('*')
      .limit(1);
      
    if (connError) {
      console.log('❌ Erro ao acessar whatsapp_connection:', connError.message);
    } else {
      console.log(`✅ whatsapp_connection acessível: ${connections?.length || 0} registros`);
    }
  } catch (err) {
    console.log('❌ Erro de acesso:', err.message);
  }
  
  console.log('\n🎉 Correção SQL concluída!');
  console.log('\n⚠️ IMPORTANTE: As políticas criadas são permissivas para debug.');
  console.log('   Em produção, implemente políticas mais restritivas baseadas em autenticação.');
}

executeSQLFix().catch(console.error);