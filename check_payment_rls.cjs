const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

async function checkPaymentRLS() {
  try {
    console.log('🔍 Verificando políticas RLS da tabela payment_settings...');
    console.log('=' .repeat(60));
    
    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );
    
    // 1. Verificar se RLS está habilitado
    console.log('\n📊 1. Verificando se RLS está habilitado:');
    const { data: rlsStatus, error: rlsError } = await supabase
      .rpc('exec_sql', {
        sql: `
          SELECT 
            schemaname,
            tablename,
            rowsecurity
          FROM pg_tables 
          WHERE tablename = 'payment_settings';
        `
      });
    
    if (rlsError) {
      console.error('❌ Erro ao verificar RLS:', rlsError);
    } else {
      console.log('✅ Status RLS:', rlsStatus);
    }
    
    // 2. Listar políticas RLS
    console.log('\n📋 2. Políticas RLS da tabela payment_settings:');
    const { data: policies, error: policiesError } = await supabase
      .rpc('exec_sql', {
        sql: `
          SELECT 
            policyname,
            permissive,
            roles,
            cmd,
            qual,
            with_check
          FROM pg_policies 
          WHERE tablename = 'payment_settings'
          ORDER BY policyname;
        `
      });
    
    if (policiesError) {
      console.error('❌ Erro ao buscar políticas:', policiesError);
    } else {
      console.log('✅ Políticas encontradas:', policies?.length || 0);

      if (policies && policies.length > 0) {
        policies.forEach((policy, index) => {
          console.log(`\n   ${index + 1}. ${policy.policyname}`);
          console.log(`      Comando: ${policy.cmd}`);
          console.log(`      Roles: ${policy.roles}`);
          console.log(`      Condição: ${policy.qual || 'N/A'}`);
          console.log(`      With Check: ${policy.with_check || 'N/A'}`);
        });
      } else {
        console.log('⚠️  Nenhuma política RLS encontrada!');
      }
    }
    
    // 3. Testar consulta com auth.uid()
    console.log('\n🧪 3. Testando auth.uid():');
    const { data: authTest, error: authError } = await supabase
      .rpc('exec_sql', {
        sql: 'SELECT auth.uid() as current_user_id;'
      });
    
    if (authError) {
      console.error('❌ Erro ao testar auth.uid():', authError);
    } else {
      console.log('✅ auth.uid():', authTest);
    }
    
    // 4. Verificar dados da tabela payment_settings
    console.log('\n📊 4. Dados da tabela payment_settings:');
    const { data: paymentData, error: paymentError } = await supabase
      .from('payment_settings')
      .select('id, professional_id, provider, is_active')
      .limit(5);
    
    if (paymentError) {
      console.error('❌ Erro ao buscar dados:', paymentError);
    } else {
      console.log('✅ Dados encontrados:', paymentData?.length || 0);
      if (paymentData && paymentData.length > 0) {
        paymentData.forEach((item, index) => {
          console.log(`   ${index + 1}. ID: ${item.id}`);
          console.log(`      Professional ID: ${item.professional_id}`);
          console.log(`      Provider: ${item.provider}`);
          console.log(`      Active: ${item.is_active}`);
        });
      }
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

checkPaymentRLS();