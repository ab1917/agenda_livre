import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function createTestProfessional() {
  console.log('🔑 Autenticando usuário de teste...');
  
  // Criar novo usuário de teste
  const testEmail = `test-${Date.now()}@example.com`;
  const testPassword = 'testpassword123';
  
  console.log('📝 Criando usuário de teste:', testEmail);
  const { error: signUpError } = await supabase.auth.signUp({
    email: testEmail,
    password: testPassword,
    options: {
      emailRedirectTo: 'http://localhost:8008' // Ignorar verificação de email
    }
  });

  if (signUpError) {
    console.error('❌ Erro ao criar usuário:', signUpError);
    return;
  }

  // Fazer login imediatamente após criar
  const { data: { user }, error: signInError } = await supabase.auth.signInWithPassword({
    email: testEmail,
    password: testPassword
  });

  if (signInError) {
    console.error('❌ Erro ao fazer login:', signInError);
    return;
  }

  console.log('✅ Usuário autenticado com sucesso:', user?.email);

  console.log('✅ Usuário autenticado:', user?.email);

  // Primeiro verificar se já existe um profissional para este usuário
  const { data: existingProfessional } = await supabase
    .from('professionals')
    .select('*')
    .eq('user_id', user?.id)
    .maybeSingle();

  if (existingProfessional) {
    console.log('ℹ️ Usuário já tem um profissional cadastrado:', existingProfessional);
    return existingProfessional;
  }

  console.log('📝 Criando perfil profissional de teste...');
  const { data: professional, error } = await supabase
    .from('professionals')
    .insert([{
      user_id: user?.id,
      name: user?.name || 'Profissional Teste',
      slug: `profissional-${user?.id?.substring(0, 8)}`,
      phone: '(11) 99999-9999',
      whatsapp_number: '(11) 99999-9999',
      plan: 'free'
    }])
    .select()
    .single();

  if (error) {
    console.error('❌ Erro ao criar profissional:', error);
    return;
  }

  console.log('✅ Profissional criado com sucesso:', professional);
  console.log('🔗 Agora tente acessar http://localhost:8008/app/setup novamente');
}

createTestProfessional().catch(console.error);
