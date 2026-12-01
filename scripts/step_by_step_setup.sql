-- PASSO 1: Execute esta query primeiro para criar o usuário
INSERT INTO auth.users (
  id, 
  email, 
  encrypted_password,
  created_at,
  updated_at
) VALUES (
  gen_random_uuid(),
  'admin@safetybr.com',
  -- Senha: Laranjeiras_777
  '$2a$10$N9qo8uLOickgx2ZMRZoMy.MrYV7ZIKL8z2Z7JYfGB03dZJQ8.9Q1O',
  now(),
  now()
);

-- PASSO 2: Execute esta query para obter o ID do usuário criado
SELECT id FROM auth.users WHERE email = 'admin@safetybr.com';

-- PASSO 3: Execute esta query substituindo o ID pelo valor obtido acima
INSERT INTO professionals (
  user_id, 
  name, 
  slug, 
  phone, 
  whatsapp_number, 
  plan, 
  address, 
  bio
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

-- PASSO 4: Verifique se foi criado corretamente
SELECT * FROM professionals WHERE slug = 'profissional-teste';
