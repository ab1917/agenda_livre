const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

async function clearUserData() {
  try {
    // Limpa tabelas públicas
    const { error: profilesError } = await supabase
      .from('user_profiles')
      .delete()
      .neq('id', 0); // Deleta todos
    
    const { error: settingsError } = await supabase
      .from('user_settings')
      .delete()
      .neq('id', 0);

    if (profilesError || settingsError) {
      throw profilesError || settingsError;
    }

    console.log('✅ Dados de usuários limpos com sucesso');
  } catch (error) {
    console.error('❌ Erro ao limpar dados:', error.message);
  }
}

clearUserData();
