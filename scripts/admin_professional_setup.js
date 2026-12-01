import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

// Use a service key if available, otherwise use anon key
const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY // Substituir por service key se disponível
);

async function setupProfessional() {
  try {
    // 1. Criar usuário via API de administração
    console.log('🔑 Criando usuário admin...');
    const { data: { user }, error: authError } = await supabase.auth.admin.createUser({
      email: 'admin@safetybr.com',
      password: 'Laranjeiras_777',
      email_confirm: true, // Confirmar email automaticamente
      user_metadata: { name: 'Profissional Teste' }
    });
    
    if (authError) throw authError;
    if (!user) throw new Error('Falha ao criar usuário admin');
    
    console.log('✅ Usuário admin criado:', user.id);

    // 2. Criar profissional associado
    console.log('📝 Criando profissional...');
    const { data: professional, error: insertError } = await supabase
      .from('professionals')
      .insert([{
        user_id: user.id,
        name: 'Profissional Teste',
        slug: `profissional-${user.id.substring(0, 8)}`,
        phone: '(11) 99999-9999',
        whatsapp_number: '(11) 99999-9999',
        plan: 'free',
        address: 'Endereço de teste',
        bio: 'Bio de teste'
      }])
      .select()
      .single();

    if (insertError) throw insertError;

    console.log('✅ Profissional criado:', professional);
    console.log('🔗 Acesse: http://localhost:8008/app/setup');
    return professional;
  } catch (error) {
    console.error('❌ Erro no setup:', error);
    throw error;
  }
}

setupProfessional();
