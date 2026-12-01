const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkUsersTableStructure() {
  try {
    console.log('🔍 Verificando estrutura da tabela users...');
    
    // Buscar um usuário para ver os campos disponíveis
    const { data: users, error } = await supabase
      .from('users')
      .select('*')
      .limit(1);
    
    if (error) {
      console.error('❌ Erro ao buscar usuários:', error);
      return;
    }
    
    if (users && users.length > 0) {
      console.log('📋 Campos disponíveis na tabela users:');
      const fields = Object.keys(users[0]);
      fields.forEach(field => {
        console.log(`- ${field}: ${typeof users[0][field]} = ${users[0][field]}`);
      });
    } else {
      console.log('⚠️ Nenhum usuário encontrado na tabela');
    }
    
    // Verificar se existe tabela professionals
    console.log('\n🔍 Verificando estrutura da tabela professionals...');
    const { data: professionals, error: profError } = await supabase
      .from('professionals')
      .select('*')
      .limit(1);
    
    if (profError) {
      console.error('❌ Erro ao buscar profissionais:', profError);
    } else if (professionals && professionals.length > 0) {
      console.log('📋 Campos disponíveis na tabela professionals:');
      const profFields = Object.keys(professionals[0]);
      profFields.forEach(field => {
        console.log(`- ${field}: ${typeof professionals[0][field]} = ${professionals[0][field]}`);
      });
    }
    
    // Verificar se existe tabela subscriptions
    console.log('\n🔍 Verificando estrutura da tabela subscriptions...');
    const { data: subscriptions, error: subError } = await supabase
      .from('subscriptions')
      .select('*')
      .limit(1);
    
    if (subError) {
      console.error('❌ Erro ao buscar assinaturas:', subError);
    } else if (subscriptions && subscriptions.length > 0) {
      console.log('📋 Campos disponíveis na tabela subscriptions:');
      const subFields = Object.keys(subscriptions[0]);
      subFields.forEach(field => {
        console.log(`- ${field}: ${typeof subscriptions[0][field]} = ${subscriptions[0][field]}`);
      });
    } else {
      console.log('⚠️ Nenhuma assinatura encontrada na tabela subscriptions');
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

checkUsersTableStructure();