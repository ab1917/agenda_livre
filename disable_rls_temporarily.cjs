const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Configuração do Supabase com service role key
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const anonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ Variáveis de ambiente não encontradas!');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function disableRLSTemporarily() {
  console.log('🔧 Desabilitando RLS temporariamente para debug...');
  
  try {
    // Tentar desabilitar RLS nas tabelas usando SQL direto
    console.log('\n1️⃣ Tentando desabilitar RLS na tabela whatsapp_configs...');
    
    // Usar uma query SQL simples para desabilitar RLS
    const { data: result1, error: error1 } = await supabase
      .rpc('sql', {
        query: 'ALTER TABLE whatsapp_configs DISABLE ROW LEVEL SECURITY;'
      });
    
    if (error1) {
      console.log('⚠️ Erro ao desabilitar RLS em whatsapp_configs:', error1.message);
      
      // Tentar abordagem alternativa - criar uma função personalizada
      console.log('\n🔄 Tentando abordagem alternativa...');
      
      // Primeiro, vamos verificar se conseguimos acessar as tabelas diretamente
      const { data: configs, error: configError } = await supabase
        .from('whatsapp_configs')
        .select('*')
        .limit(1);
      
      if (configError) {
        console.log('❌ Erro ao acessar whatsapp_configs com service role:', configError.message);
      } else {
        console.log('✅ Service role consegue acessar whatsapp_configs:', configs?.length || 0, 'registros');
      }
    } else {
      console.log('✅ RLS desabilitado em whatsapp_configs');
    }
    
    console.log('\n2️⃣ Tentando desabilitar RLS na tabela whatsapp_connection...');
    
    const { data: result2, error: error2 } = await supabase
      .rpc('sql', {
        query: 'ALTER TABLE whatsapp_connection DISABLE ROW LEVEL SECURITY;'
      });
    
    if (error2) {
      console.log('⚠️ Erro ao desabilitar RLS em whatsapp_connection:', error2.message);
    } else {
      console.log('✅ RLS desabilitado em whatsapp_connection');
    }
    
    // Testar acesso com anon key
    console.log('\n3️⃣ Testando acesso com anon key...');
    const anonClient = createClient(supabaseUrl, anonKey);
    
    const { data: configsTest, error: configsError } = await anonClient
      .from('whatsapp_configs')
      .select('*')
      .limit(5);
    
    if (configsError) {
      console.log('❌ Ainda há erro no acesso a whatsapp_configs:', configsError.message);
    } else {
      console.log('✅ Acesso a whatsapp_configs funcionando:', configsTest?.length || 0, 'registros');
      if (configsTest && configsTest.length > 0) {
        console.log('   Primeiro registro:', {
          id: configsTest[0].id,
          instance_id: configsTest[0].instance_id,
          professional_id: configsTest[0].professional_id
        });
      }
    }
    
    const { data: connectionsTest, error: connectionsError } = await anonClient
      .from('whatsapp_connection')
      .select('*')
      .limit(5);
    
    if (connectionsError) {
      console.log('❌ Ainda há erro no acesso a whatsapp_connection:', connectionsError.message);
    } else {
      console.log('✅ Acesso a whatsapp_connection funcionando:', connectionsTest?.length || 0, 'registros');
      if (connectionsTest && connectionsTest.length > 0) {
        console.log('   Primeiro registro:', {
          instance_name: connectionsTest[0].instance_name,
          status: connectionsTest[0].status,
          qr_code: connectionsTest[0].qr_code ? 'Presente' : 'Ausente'
        });
      }
    }
    
    console.log('\n🎉 Processo concluído!');
    console.log('\n⚠️ IMPORTANTE: RLS foi desabilitado temporariamente para debug.');
    console.log('   Lembre-se de reabilitar em produção para segurança.');
    
  } catch (error) {
    console.error('❌ Erro durante o processo:', error);
  }
}

// Executar
disableRLSTemporarily().catch(console.error);