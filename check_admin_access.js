import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || '';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || '';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testAdminAccess() {
  try {
    // First, try to sign in as admin
    console.log('🔐 Tentando fazer login como admin...');
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: 'comercial@safetybr79.com.br',
      password: 'Laranjeiras_777' // Using existing user credentials
    });

    if (authError) {
      console.log('❌ Erro no login:', authError.message);
      return;
    }

    console.log('✅ Login realizado com sucesso!');
    console.log('👤 Usuário:', authData.user.email);

    // Now try to access whatsapp_connection data
    console.log('\n📊 Tentando acessar dados de whatsapp_connection...');
    const { data: connections, error: connectionsError } = await supabase
      .from('whatsapp_connection')
      .select('*');

    if (connectionsError) {
      console.log('❌ Erro ao acessar conexões:', connectionsError.message);
      return;
    }

    console.log('✅ Dados acessados com sucesso!');
    console.log('📋 Total de conexões:', connections.length);
    connections.forEach(conn => {
      console.log(`  - ${conn.instance_name}: ${conn.status} (${conn.professional_name})`);
    });

  } catch (error) {
    console.error('💥 Erro geral:', error.message);
  }
}

testAdminAccess();