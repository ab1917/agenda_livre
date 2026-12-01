import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

// Use existing anon key
const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function insertTestProfessional() {
  try {
    console.log('� Buscando usuário existente...');
    const { data: users, error: usersError } = await supabase
      .from('auth.users')
      .select('id')
      .limit(1);

    if (usersError || !users?.length) throw new Error('Nenhum usuário encontrado');
    
    const userId = users[0].id;
    console.log('✅ Usuário encontrado:', userId);
    
    console.log('📝 Inserindo profissional de teste...');
    const { data, error } = await supabase
      .from('professionals')
      .insert([{
        user_id: userId,
        name: 'Profissional Teste',
        slug: `profissional-${userId.substring(0, 8)}`,
        phone: '(11) 99999-9999',
        whatsapp_number: '(11) 99999-9999',
        plan: 'free'
      }])
      .select();

    if (error) throw error;
    
    console.log('✅ Profissional inserido:', data);
    console.log('🔗 Acesse: http://localhost:8008/app/setup');
  } catch (error) {
    console.error('❌ Erro:', error);
  }
}

insertTestProfessional();
