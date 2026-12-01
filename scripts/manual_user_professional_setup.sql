-- Script para criar usuário e profissional manualmente
-- Usa conexão direta ao PostgreSQL (não passa pelo auth do Supabase)

-- 1. Criar usuário diretamente na tabela auth.users
INSERT INTO auth.users (
  id,
  email,
  encrypted_password,
  created_at,
  updated_at
) VALUES (
  gen_random_uuid(),
  'admin@safetybr.com',
  crypt('Laranjeiras_777', gen_salt('bf')),
  now(),
  now()
)
RETURNING id;

-- 2. Criar profissional associado ao usuário
-- Substitua o user_id pelo ID retornado acima
INSERT INTO public.professionals (
  user_id,
  name,
  slug,
  phone,
  whatsapp_number,
  plan
) VALUES (
  'ID_DO_USUARIO_AQUI', -- Substitua pelo ID retornado na primeira query
  'Profissional Teste',
  'profissional-teste',
  '(11) 99999-9999',
  '(11) 99999-9999',
  'free'
);

-- 3. Verificar inserção
SELECT * FROM public.professionals 
WHERE slug = 'profissional-teste';
