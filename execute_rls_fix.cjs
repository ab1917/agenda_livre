const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Variáveis de ambiente do Supabase não encontradas!');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function executeRLSFix() {
  console.log(' 🔧 Executando correção das políticas RLS... ');
  console.log(' ============================================================ ');
  console.log('');

  // Primeiro, verificar políticas existentes
  console.log(' 📝 Verificando políticas existentes... ');
  try {
    const { data, error } = await supabase
      .from('pg_policies')
      .select('schemaname, tablename, policyname, permissive, roles, cmd, qual')
      .eq('tablename', 'payment_settings');
    
    if (error) {
      console.error(' ❌ Erro ao verificar políticas:', error);
    } else {
      console.log(' ✅ Políticas encontradas:', data);
    }
  } catch (err) {
    console.error(' ❌ Erro:', err);
  }
  console.log('');

  // Instruções para execução manual das queries DDL
  console.log(' ⚠️  As seguintes queries DDL devem ser executadas manualmente no Supabase Dashboard:');
  console.log(' 📋 Acesse: Supabase Dashboard → SQL Editor → Cole e execute:');
  console.log('');
  
  const ddlQueries = [
    "DROP POLICY IF EXISTS \"Allow anon users to read active payment settings\" ON payment_settings;",
    "DROP POLICY IF EXISTS \"Acesso público para Edge Functions\" ON payment_settings;",
    "CREATE POLICY \"public_read_active_payment_settings\" ON payment_settings FOR SELECT TO public USING (is_active = true);"
  ];
  
  ddlQueries.forEach((query, index) => {
    console.log(`${index + 1}. ${query}`);
  });
  
  console.log('');
  console.log(' 📝 Testando acesso às configurações de pagamento... ');
  
  try {
    const { data, error } = await supabase
      .from('payment_settings')
      .select('id, professional_id, provider, is_active')
      .eq('is_active', true)
      .limit(5);
    
    if (error) {
      console.error(' ❌ Erro ao testar acesso:', error);
    } else {
      console.log(' ✅ Configurações de pagamento ativas encontradas:', data);
    }
  } catch (err) {
    console.error(' ❌ Erro:', err);
  }

  console.log('');
  console.log(' 🎉 Verificação concluída! Execute as queries DDL manualmente no Supabase Dashboard.');
}

executeRLSFix().catch(console.error);