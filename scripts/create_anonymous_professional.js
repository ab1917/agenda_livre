import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function createAnonymousProfessional() {
  try {
    console.log('🔑 Criando sessão anônima...');
    const { data: { user }, error: authError } = await supabase.auth.signInAnonymously();

    if (authError) throw authError;
    console.log('✅ Sessão anônima criada para:', user?.id);

    console.log('📝 Criando profissional temporário...');
    const { data: professional, error: insertError } = await supabase
      .from('professionals')
      .insert([{
        user_id: user?.id,
        name: 'Profissional Temporário',
        slug: `temp-${user?.id?.substring(0, 8)}`,
        phone: '(11) 99999-9999',
        plan: 'free'
      }])
      .select()
      .single();

    if (insertError) throw insertError;
    
    console.log('✅ Profissional criado:', professional);
    console.log('🔗 Acesse: http://localhost:8008/app/setup');
  } catch (error) {
    console.error('❌ Erro:', error);
  }
}

createAnonymousProfessional();
