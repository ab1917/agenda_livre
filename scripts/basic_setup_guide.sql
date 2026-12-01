-- Guia passo a passo para configurar manualmente no Supabase SQL Editor

-- 1. PRIMEIRO execute esta query para criar o usuário:
INSERT INTO auth.users (id, email, encrypted_password) 
VALUES (
  gen_random_uuid(), 
  'admin@safetybr.com',
  -- Senha: Laranjeiras_777
  '$2a$10$N9qo8uLOickgx2ZMRZoMy.MrYV7ZIKL8z2Z7JYfGB03dZJQ8.9Q1O'
);

-- 2. DEPOIS execute esta query para pegar o ID do usuário criado:
SELECT id FROM auth.users WHERE email = 'admin@safetybr.com';

-- 3. FINALMENTE execute esta query (substitua o ID pelo valor obtido acima):
INSERT INTO public.professionals (
  "user_id", "name", "slug", "phone", "whatsapp_number", "plan", "address", "bio"
) VALUES (
  'ID_DO_USUARIO_AQUI',
  'Profissional Teste',
  'profissional-teste',
  '(11) 99999-9999',
  '(11) 99999-9999',
  'free',
  'Endereço de teste',
  'Bio de teste'
);

-- 4. Verifique se foi criado:
SELECT * FROM professionals WHERE slug = 'profissional-teste';
