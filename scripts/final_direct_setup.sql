-- Script para executar no Supabase SQL Editor
-- Cria usuário e profissional diretamente no banco

-- 1. Desative temporariamente o RLS se necessário
ALTER TABLE auth.users DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.professionals DISABLE ROW LEVEL SECURITY;

-- 2. Crie o usuário diretamente
INSERT INTO auth.users (
  id,
  email,
  encrypted_password,
  created_at,
  updated_at,
  email_confirmed_at,
  raw_user_meta_data
) VALUES (
  gen_random_uuid(),
  'admin@safetybr.com',
  -- Senha: Laranjeiras_777
  '$2a$10$N9qo8uLOickgx2ZMRZoMy.MrYV7ZIKL8z2Z7JYfGB03dZJQ8.9Q1O',
  now(),
  now(),
  now(),
  '{"name": "Profissional Teste", "is_admin": true}'::jsonb
);

-- 3. Obtenha o ID do usuário criado
WITH new_user AS (
  SELECT id FROM auth.users WHERE email = 'admin@safetybr.com' LIMIT 1
)

-- 4. Crie o profissional associado
INSERT INTO public.professionals (
  user_id, name, slug, phone, whatsapp_number, plan, address, bio
)
SELECT 
  id,
  'Profissional Teste',
  'profissional-teste',
  '(11) 99999-9999',
  '(11) 99999-9999',
  'free',
  'Endereço de teste',
  'Bio de teste'
FROM new_user;

-- 5. Reative o RLS
ALTER TABLE auth.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.professionals ENABLE ROW LEVEL SECURITY;

-- 6. Verifique a criação
SELECT * FROM public.professionals WHERE slug = 'profissional-teste';
