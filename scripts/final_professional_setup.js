import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function setupTestProfessional() {
  try {
    // 1. Tentar autenticar com usuário de teste
    console.log('🔑 Tentando autenticar usuário de teste...');
    let user;
    const { data: { user: authUser }, error: authError } = await supabase.auth.signInWithPassword({
      email: process.env.TEST_USER_EMAIL,
      password: process.env.TEST_USER_PASSWORD
    });

    if (authError) {
      // 2. Se falhar, criar novo usuário
      console.log('⚠️ Criando novo usuário de teste...');
      const { data: { user: newUser }, error: signUpError } = await supabase.auth.signUp({
        email: process.env.TEST_USER_EMAIL,
        password: process.env.TEST_USER_PASSWORD,
        options: { emailRedirectTo: 'http://localhost:8008' }
      });
      if (signUpError) throw signUpError;
      user = newUser;
    } else {
      user = authUser;
    }

    if (!user) throw new Error('Falha ao obter usuário');
    console.log('✅ Usuário configurado:', user.email);

    // 3. Verificar se profissional já existe
    const { data: existingProfessional } = await supabase
      .from('professionals')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (existingProfessional) {
      console.log('ℹ️ Profissional já existe:', existingProfessional);
      return existingProfessional;
    }

    // 4. Criar novo profissional
    console.log('📝 Criando profissional de teste...');
    const { data: professional, error: insertError } = await supabase
      .from('professionals')
      .insert([{
        user_id: user.id,
        name: 'Profissional Teste',
        slug: `profissional-${user.id.substring(0, 8)}`,
        phone: '(11) 99999-9999',
        whatsapp_number: '(11) 99999-9999',
        plan: 'free'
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

setupTestProfessional();
