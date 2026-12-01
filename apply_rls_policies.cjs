const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ Variáveis de ambiente do Supabase não encontradas!');
  console.error('Certifique-se de que VITE_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY estão definidas.');
  process.exit(1);
}

// Usar service role key para operações administrativas
const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function applyRLSPolicies() {
  console.log(' 🔧 Aplicando políticas RLS para payment_settings... ');
  console.log(' ============================================================ ');
  console.log('');

  const policies = [
    {
      name: 'Removendo política antiga 1',
      sql: `DROP POLICY IF EXISTS "Allow anon users to read active payment settings" ON payment_settings`
    },
    {
      name: 'Removendo política antiga 2', 
      sql: `DROP POLICY IF EXISTS "Acesso público para Edge Functions" ON payment_settings`
    },
    {
      name: 'Criando nova política pública',
      sql: `CREATE POLICY "public_read_active_payment_settings" ON payment_settings FOR SELECT TO public USING (is_active = true)`
    }
  ];

  for (const policy of policies) {
    console.log(` 📝 ${policy.name}... `);
    
    try {
      const { data, error } = await supabase.rpc('exec_sql', {
        sql: policy.sql
      });
      
      if (error) {
        // Se a função exec_sql não existir, tentamos uma abordagem alternativa
        if (error.code === 'PGRST202') {
          console.log(' ⚠️  Função exec_sql não disponível. Execute manualmente no Supabase Dashboard:');
          console.log(` ${policy.sql};`);
        } else {
          console.error(' ❌ Erro:', error);
        }
      } else {
        console.log(' ✅ Sucesso!');
      }
    } catch (err) {
      console.error(' ❌ Erro:', err);
    }
    
    console.log('');
  }

  // Testar acesso após aplicar políticas
  console.log(' 📝 Testando acesso às configurações de pagamento... ');
  
  try {
    // Criar um cliente anônimo para testar
    const anonClient = createClient(supabaseUrl, process.env.VITE_SUPABASE_ANON_KEY);
    
    const { data, error } = await anonClient
      .from('payment_settings')
      .select('id, professional_id, provider, is_active')
      .eq('is_active', true)
      .limit(5);
    
    if (error) {
      console.error(' ❌ Erro no teste de acesso anônimo:', error);
    } else {
      console.log(' ✅ Acesso anônimo funcionando! Configurações encontradas:', data.length);
      console.log(' 📊 Dados:', data);
    }
  } catch (err) {
    console.error(' ❌ Erro no teste:', err);
  }

  console.log('');
  console.log(' 🎉 Processo concluído!');
}

applyRLSPolicies().catch(console.error);