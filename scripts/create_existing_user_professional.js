import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function createProfessionalForUser() {
  try {
    const userId = '6bdc0df8-2f7b-48a0-a78e-dcc05eda5154';
    
    console.log('📝 Criando profissional para usuário existente...');
    const { data: professional, error: insertError } = await supabase
      .from('professionals')
      .insert([{
        user_id: userId,
        name: 'Profissional Comercial',
        slug: `comercial-${userId.substring(0, 8)}`,
        phone: '(11) 99999-9999',
        whatsapp_number: '(11) 99999-9999',
        plan: 'free',
        address: 'Endereço comercial',
        bio: 'Perfil comercial'
      }])
      .select()
      .single();

    if (insertError) throw insertError;

    console.log('✅ Profissional criado:', professional);
    console.log('🔗 Acesse: http://localhost:8008/app/setup');
    return professional;
  } catch (error) {
    console.error('❌ Erro ao criar profissional:', error);
    throw error;
  }
}

createProfessionalForUser();
