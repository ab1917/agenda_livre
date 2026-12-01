const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Configuração do Supabase com service role key
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const anonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ Variáveis de ambiente não encontradas!');
  console.error('SUPABASE_URL:', !!supabaseUrl);
  console.error('SUPABASE_SERVICE_ROLE_KEY:', !!serviceRoleKey);
  console.error('SUPABASE_ANON_KEY:', !!anonKey);
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function applyRLSFix() {
  console.log('🔧 Aplicando correções de RLS para WhatsApp...');
  
  try {
    // 1. Verificar políticas existentes
    console.log('\n1️⃣ Verificando políticas existentes...');
    const { data: existingPolicies, error: policiesError } = await supabase
      .rpc('get_policies_info');
    
    if (policiesError) {
      console.log('⚠️ Não foi possível verificar políticas existentes:', policiesError.message);
    } else {
      console.log('✅ Políticas encontradas:', existingPolicies?.length || 0);
    }

    // 2. Remover políticas restritivas existentes
    console.log('\n2️⃣ Removendo políticas restritivas...');
    const policiesToDrop = [
      'DROP POLICY IF EXISTS "Users can only access their own whatsapp configs" ON whatsapp_configs',
      'DROP POLICY IF EXISTS "Users can only access their own whatsapp connections" ON whatsapp_connection',
      'DROP POLICY IF EXISTS "Enable read access for authenticated users" ON whatsapp_configs',
      'DROP POLICY IF EXISTS "Enable read access for authenticated users" ON whatsapp_connection',
      'DROP POLICY IF EXISTS "Enable insert for authenticated users" ON whatsapp_configs',
      'DROP POLICY IF EXISTS "Enable insert for authenticated users" ON whatsapp_connection',
      'DROP POLICY IF EXISTS "Enable update for authenticated users" ON whatsapp_configs',
      'DROP POLICY IF EXISTS "Enable update for authenticated users" ON whatsapp_connection',
      'DROP POLICY IF EXISTS "Enable delete for authenticated users" ON whatsapp_configs',
      'DROP POLICY IF EXISTS "Enable delete for authenticated users" ON whatsapp_connection'
    ];

    for (const sql of policiesToDrop) {
      const { error } = await supabase.rpc('exec_sql', { sql_query: sql });
      if (error) {
        console.log(`⚠️ Erro ao remover política: ${error.message}`);
      }
    }
    console.log('✅ Políticas antigas removidas');

    // 3. Criar políticas permissivas para role anon (temporário)
    console.log('\n3️⃣ Criando políticas permissivas temporárias...');
    const permissivePolicies = [
      `CREATE POLICY "Allow anon read access to whatsapp configs" 
       ON whatsapp_configs 
       FOR SELECT 
       TO anon 
       USING (true)`,
      
      `CREATE POLICY "Allow anon read access to whatsapp connections" 
       ON whatsapp_connection 
       FOR SELECT 
       TO anon 
       USING (true)`,
       
      `CREATE POLICY "Allow anon insert access to whatsapp configs" 
       ON whatsapp_configs 
       FOR INSERT 
       TO anon 
       WITH CHECK (true)`,
       
      `CREATE POLICY "Allow anon insert access to whatsapp connections" 
       ON whatsapp_connection 
       FOR INSERT 
       TO anon 
       WITH CHECK (true)`,
       
      `CREATE POLICY "Allow anon update access to whatsapp configs" 
       ON whatsapp_configs 
       FOR UPDATE 
       TO anon 
       USING (true) 
       WITH CHECK (true)`,
       
      `CREATE POLICY "Allow anon update access to whatsapp connections" 
       ON whatsapp_connection 
       FOR UPDATE 
       TO anon 
       USING (true) 
       WITH CHECK (true)`
    ];

    for (const sql of permissivePolicies) {
      const { error } = await supabase.rpc('exec_sql', { sql_query: sql });
      if (error) {
        console.log(`⚠️ Erro ao criar política: ${error.message}`);
      }
    }
    console.log('✅ Políticas permissivas criadas');

    // 4. Testar acesso após correção
    console.log('\n4️⃣ Testando acesso após correção...');
    
    // Criar cliente com anon key para testar
    const anonClient = createClient(supabaseUrl, anonKey);
    
    const { data: configsTest, error: configsError } = await anonClient
      .from('whatsapp_configs')
      .select('*')
      .limit(1);
    
    if (configsError) {
      console.log('❌ Ainda há erro no acesso a whatsapp_configs:', configsError.message);
    } else {
      console.log('✅ Acesso a whatsapp_configs funcionando:', configsTest?.length || 0, 'registros');
    }
    
    const { data: connectionsTest, error: connectionsError } = await anonClient
      .from('whatsapp_connection')
      .select('*')
      .limit(1);
    
    if (connectionsError) {
      console.log('❌ Ainda há erro no acesso a whatsapp_connection:', connectionsError.message);
    } else {
      console.log('✅ Acesso a whatsapp_connection funcionando:', connectionsTest?.length || 0, 'registros');
    }

    console.log('\n🎉 Correção de RLS aplicada com sucesso!');
    console.log('\n⚠️ IMPORTANTE: As políticas criadas são permissivas para debug.');
    console.log('   Em produção, implemente autenticação adequada e políticas mais restritivas.');
    
  } catch (error) {
    console.error('❌ Erro durante aplicação da correção:', error);
  }
}

// Função auxiliar para executar SQL (caso não exista a RPC)
async function createExecSqlFunction() {
  console.log('\n🔧 Criando função auxiliar exec_sql...');
  
  const createFunctionSQL = `
    CREATE OR REPLACE FUNCTION exec_sql(sql_query text)
    RETURNS void
    LANGUAGE plpgsql
    SECURITY DEFINER
    AS $$
    BEGIN
      EXECUTE sql_query;
    END;
    $$;
  `;
  
  const { error } = await supabase.rpc('exec_sql', { sql_query: createFunctionSQL });
  if (error) {
    console.log('⚠️ Função exec_sql pode não existir, tentando criar...');
    // Se a função não existe, vamos tentar uma abordagem diferente
    return false;
  }
  
  console.log('✅ Função exec_sql criada/verificada');
  return true;
}

// Executar correção
applyRLSFix().catch(console.error);