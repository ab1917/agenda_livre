const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ Variáveis de ambiente não encontradas');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function executeDirectSQL() {
  console.log('🔧 Aplicando correção direta de RLS...');
  
  // Primeiro, vamos tentar criar uma função SQL personalizada
  console.log('\n1️⃣ Criando função SQL personalizada...');
  
  try {
    // Criar função para executar SQL
    const createFunctionSQL = `
      CREATE OR REPLACE FUNCTION execute_sql(sql_text text)
      RETURNS text
      LANGUAGE plpgsql
      SECURITY DEFINER
      AS $$
      BEGIN
        EXECUTE sql_text;
        RETURN 'SUCCESS';
      EXCEPTION
        WHEN OTHERS THEN
          RETURN 'ERROR: ' || SQLERRM;
      END;
      $$;
    `;
    
    const { data, error } = await supabase.rpc('sql', {
      query: createFunctionSQL
    });
    
    if (error) {
      console.log('⚠️ Erro ao criar função:', error.message);
    } else {
      console.log('✅ Função SQL criada com sucesso');
    }
  } catch (err) {
    console.log('⚠️ Erro:', err.message);
  }
  
  console.log('\n2️⃣ Executando correções RLS...');
  
  const sqlCommands = [
    'ALTER TABLE whatsapp_configs DISABLE ROW LEVEL SECURITY',
    'ALTER TABLE whatsapp_connection DISABLE ROW LEVEL SECURITY',
    'DROP POLICY IF EXISTS "Allow anon read access to whatsapp configs" ON whatsapp_configs',
    'DROP POLICY IF EXISTS "Allow anon full access to whatsapp configs" ON whatsapp_configs',
    'DROP POLICY IF EXISTS "Allow anon full access to whatsapp connections" ON whatsapp_connection',
    'ALTER TABLE whatsapp_configs ENABLE ROW LEVEL SECURITY',
    'ALTER TABLE whatsapp_connection ENABLE ROW LEVEL SECURITY',
    `CREATE POLICY "Allow anon full access to whatsapp configs" ON whatsapp_configs FOR ALL TO anon USING (true) WITH CHECK (true)`,
    `CREATE POLICY "Allow anon full access to whatsapp connections" ON whatsapp_connection FOR ALL TO anon USING (true) WITH CHECK (true)`
  ];
  
  for (let i = 0; i < sqlCommands.length; i++) {
    const sql = sqlCommands[i];
    console.log(`\n📝 Comando ${i + 1}/${sqlCommands.length}: ${sql.substring(0, 60)}...`);
    
    try {
      const { data, error } = await supabase.rpc('execute_sql', {
        sql_text: sql
      });
      
      if (error) {
        console.log(`⚠️ Erro: ${error.message}`);
      } else {
        console.log(`✅ Resultado: ${data}`);
      }
    } catch (err) {
      console.log(`⚠️ Erro de execução: ${err.message}`);
    }
  }
  
  console.log('\n3️⃣ Testando acesso após correção...');
  
  // Testar com anon key
  const anonSupabase = createClient(supabaseUrl, process.env.VITE_SUPABASE_ANON_KEY);
  
  try {
    // Teste 1: Tentar ler configurações
    const { data: configs, error: configError } = await anonSupabase
      .from('whatsapp_configs')
      .select('*')
      .limit(1);
      
    if (configError) {
      console.log('❌ whatsapp_configs ainda não acessível:', configError.message);
    } else {
      console.log(`✅ whatsapp_configs acessível: ${configs?.length || 0} registros`);
    }
    
    // Teste 2: Tentar criar uma configuração
    const { data: newConfig, error: insertError } = await anonSupabase
      .from('whatsapp_configs')
      .insert({
        professional_id: '87aebc36-62b9-4481-bb3b-4b997b8149b2',
        instance_id: 'prof_7498c2be_af39_4e8b_b087_2a08a15cbb47',
        auto_reply: false,
        auto_confirm: false,
        welcome_message: 'Olá! Como posso ajudar?',
        confirmation_message: 'Agendamento confirmado!',
        reminder_enabled: true,
        reminder_hours: 24
      })
      .select()
      .single();
      
    if (insertError) {
      console.log('❌ Erro ao criar configuração:', insertError.message);
    } else {
      console.log('✅ Configuração criada com sucesso:', newConfig?.id);
    }
    
  } catch (err) {
    console.log('❌ Erro geral:', err.message);
  }
  
  console.log('\n🎉 Processo concluído!');
  console.log('\n📋 Próximos passos:');
  console.log('   1. Verificar se o frontend agora consegue acessar whatsapp_configs');
  console.log('   2. Testar a geração do QR code');
  console.log('   3. Implementar autenticação adequada em produção');
}

executeDirectSQL().catch(console.error);