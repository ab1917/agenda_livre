require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

// Configuração do Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseServiceKey || !supabaseAnonKey) {
  console.error('❌ Variáveis de ambiente do Supabase não encontradas');
  process.exit(1);
}

// Cliente com chave de serviço (admin)
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

// Cliente com chave anônima (como o frontend)
const supabaseClient = createClient(supabaseUrl, supabaseAnonKey);

async function diagnosticAndFix() {
  console.log('🔍 Diagnóstico do Problema de Autenticação - Configurações de Pagamento\n');
  
  try {
    // 1. Verificar se a tabela payment_settings existe tentando fazer uma query
    console.log('1️⃣ Verificando se a tabela payment_settings existe...');
    const { data: testTable, error: tableTestError } = await supabaseAdmin
      .from('payment_settings')
      .select('id')
      .limit(1);
    
    if (tableTestError && tableTestError.message.includes('does not exist')) {
      console.log('❌ Tabela payment_settings não existe');
      console.log('📝 Execute primeiro: node create-payments-table.cjs');
      return;
    }
    
    if (tableTestError && !tableTestError.message.includes('does not exist')) {
      console.log('⚠️ Tabela existe mas há problemas de acesso:', tableTestError.message);
    } else {
      console.log('✅ Tabela payment_settings existe e é acessível');
    }
    
    // 2. Verificar políticas RLS (simplificado)
    console.log('\n2️⃣ Verificando acesso à tabela payment_settings...');
    console.log('⚠️ Pularemos a verificação detalhada de políticas RLS por limitações de acesso');
    
    // 3. Verificar se existe algum profissional para teste
    console.log('\n3️⃣ Verificando profissionais existentes...');
    const { data: professionals, error: profError } = await supabaseAdmin
      .from('professionals')
      .select('id, name, user_id')
      .limit(5);
    
    if (profError) {
      console.error('❌ Erro ao buscar profissionais:', profError.message);
      return;
    }
    
    console.log(`✅ Encontrados ${professionals?.length || 0} profissionais`);
    if (professionals && professionals.length > 0) {
      console.log('📋 Primeiros profissionais:');
      professionals.forEach(prof => {
        console.log(`   - ${prof.name} (ID: ${prof.id})`);
      });
    }
    
    // 4. Preparar SQL para correção das políticas RLS
    console.log('\n4️⃣ Preparando correção das políticas RLS...');
    
    const fixRLSSQL = `
-- Remover políticas conflitantes se existirem
DROP POLICY IF EXISTS "Acesso público para Edge Functions" ON payment_settings;
DROP POLICY IF EXISTS "Allow authenticated users to read active payment settings" ON payment_settings;
DROP POLICY IF EXISTS "public_read_payment_settings" ON payment_settings;
DROP POLICY IF EXISTS "authenticated_read_own_payment_settings" ON payment_settings;
DROP POLICY IF EXISTS "authenticated_insert_own_payment_settings" ON payment_settings;
DROP POLICY IF EXISTS "authenticated_update_own_payment_settings" ON payment_settings;
DROP POLICY IF EXISTS "authenticated_delete_own_payment_settings" ON payment_settings;

-- Política para permitir acesso público de leitura (necessário para Edge Functions)
CREATE POLICY "public_read_payment_settings" ON payment_settings
  FOR SELECT
  USING (true);

-- Política para permitir que usuários autenticados vejam suas próprias configurações
CREATE POLICY "authenticated_read_own_payment_settings" ON payment_settings
  FOR SELECT
  TO authenticated
  USING (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  );

-- Política para permitir que usuários autenticados insiram suas configurações
CREATE POLICY "authenticated_insert_own_payment_settings" ON payment_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  );

-- Política para permitir que usuários autenticados atualizem suas configurações
CREATE POLICY "authenticated_update_own_payment_settings" ON payment_settings
  FOR UPDATE
  TO authenticated
  USING (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  );

-- Política para permitir que usuários autenticados deletem suas configurações
CREATE POLICY "authenticated_delete_own_payment_settings" ON payment_settings
  FOR DELETE
  TO authenticated
  USING (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  );
    `;
    
    console.log('📝 Execute este SQL no Supabase Dashboard (SQL Editor):');
    console.log('🔗 https://supabase.com/dashboard/project/oujlbmfqsgwsxddgualz/sql');
    console.log('\n' + fixRLSSQL);
    
    // 5. Testar acesso com cliente anônimo
    console.log('\n5️⃣ Testando acesso com cliente anônimo...');
    const { data: testData, error: testError } = await supabaseClient
      .from('payment_settings')
      .select('id, provider, is_active')
      .limit(1);
    
    if (testError) {
      console.error('❌ Erro no teste com cliente anônimo:', testError.message);
    } else {
      console.log('✅ Cliente anônimo consegue acessar payment_settings');
      console.log(`📊 Configurações encontradas: ${testData?.length || 0}`);
    }
    
    // 6. Instruções finais
    console.log('\n🎯 PRÓXIMOS PASSOS:');
    console.log('\n1. Se o erro persistir, verifique se o usuário está realmente logado:');
    console.log('   - Abra o DevTools do navegador');
    console.log('   - Vá para Application > Local Storage');
    console.log('   - Procure por chaves que começam com "supabase"');
    console.log('\n2. Teste fazer logout e login novamente');
    console.log('\n3. Se ainda houver problemas, execute este SQL manualmente no Supabase Dashboard:');
    console.log('\n```sql');
    console.log('-- Verificar se auth.uid() retorna algo para o usuário atual');
    console.log('SELECT auth.uid() as current_user_id;');
    console.log('');
    console.log('-- Verificar se o usuário tem um profissional associado');
    console.log('SELECT p.id, p.name, p.user_id ');
    console.log('FROM professionals p ');
    console.log('WHERE p.user_id = auth.uid();');
    console.log('```');
    
    console.log('\n✅ Diagnóstico concluído!');
    
  } catch (error) {
    console.error('❌ Erro durante o diagnóstico:', error.message);
  }
}

diagnosticAndFix();