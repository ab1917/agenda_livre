const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Variáveis de ambiente do Supabase não encontradas');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkRLSPolicies() {
  try {
    console.log('🔍 Verificando políticas RLS da tabela automation_logs...');
    console.log('=' .repeat(60));
    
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
          WHERE tablename = 'automation_logs';
        `
      });
    
    if (rlsError) {
      console.error('❌ Erro ao verificar RLS:', rlsError);
    } else {
      console.log('✅ Status RLS:', rlsStatus);
    }
    
    // 2. Listar políticas RLS
    console.log('\n📋 2. Políticas RLS da tabela automation_logs:');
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
          WHERE tablename = 'automation_logs'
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
      }
    }
    
    // 3. Verificar estrutura da tabela
    console.log('\n🏗️  3. Estrutura da tabela automation_logs:');
    const { data: columns, error: columnsError } = await supabase
      .rpc('exec_sql', {
        sql: `
          SELECT 
            column_name,
            data_type,
            is_nullable,
            column_default
          FROM information_schema.columns 
          WHERE table_name = 'automation_logs'
          ORDER BY ordinal_position;
        `
      });
    
    if (columnsError) {
      console.error('❌ Erro ao buscar colunas:', columnsError);
    } else {
      console.log('✅ Colunas da tabela:');
      if (columns && columns.length > 0) {
        columns.forEach(col => {
          console.log(`   - ${col.column_name}: ${col.data_type} (${col.is_nullable === 'YES' ? 'nullable' : 'not null'})`);
          if (col.column_default) {
            console.log(`     Default: ${col.column_default}`);
          }
        });
      }
    }
    
    // 4. Tentar buscar dados usando service role
    console.log('\n📊 4. Tentando buscar dados com service role:');
    const { data: logs, error: logsError } = await supabase
      .from('automation_logs')
      .select('*')
      .limit(5);
    
    if (logsError) {
      console.error('❌ Erro ao buscar logs:', logsError);
    } else {
      console.log(`✅ Registros encontrados: ${logs?.length || 0}`);
      if (logs && logs.length > 0) {
        console.log('\n📋 Primeiros registros:');
        logs.forEach((log, index) => {
          console.log(`   ${index + 1}. ID: ${log.id}`);
          console.log(`      Professional ID: ${log.professional_id}`);
          console.log(`      Event Type: ${log.event_type}`);
          console.log(`      Status: ${log.status}`);
          console.log(`      Created At: ${log.created_at}`);
        });
      }
    }
    
    // 5. Verificar se há dados em outras tabelas relacionadas
    console.log('\n🔗 5. Verificando dados relacionados:');
    
    // Verificar professionals
    const { data: professionals, error: profError } = await supabase
      .from('professionals')
      .select('id, user_id')
      .eq('user_id', '612985af-b040-4c72-8d78-ccbe038973b1');
    
    if (profError) {
      console.error('❌ Erro ao buscar professional:', profError);
    } else {
      console.log(`✅ Professional encontrado: ${professionals?.length || 0}`);
      if (professionals && professionals.length > 0) {
        console.log(`   ID: ${professionals[0].id}`);
      }
    }
    
    // Verificar appointments
    const professionalId = '87aebc36-62b9-4481-bb3b-4b997b8149b2';
    const { data: appointments, error: appError } = await supabase
      .from('appointments')
      .select('id, created_at, status')
      .eq('professional_id', professionalId)
      .limit(5);
    
    if (appError) {
      console.error('❌ Erro ao buscar appointments:', appError);
    } else {
      console.log(`✅ Appointments encontrados: ${appointments?.length || 0}`);
    }
    
    console.log('\n💡 CONCLUSÕES:');
    console.log('   - A tabela automation_logs existe mas pode estar vazia');
    console.log('   - As políticas RLS podem estar impedindo inserções');
    console.log('   - Os dados hardcoded no DashboardNew.tsx não estão sendo persistidos');
    console.log('   - É necessário verificar se as mensagens WhatsApp são realmente enviadas');
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

checkRLSPolicies();