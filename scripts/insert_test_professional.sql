-- Script para inserir um profissional de teste manualmente no Supabase
-- Execute no SQL Editor do Supabase Dashboard

-- Primeiro obtenha um user_id válido da tabela auth.users:
-- SELECT id FROM auth.users LIMIT 1;

INSERT INTO professionals (
  user_id,
  name,
  slug,
  phone,
  whatsapp_number,
  plan
) VALUES (
  '00000000-0000-0000-0000-000000000000', -- Substitua pelo user_id real
  'Profissional Teste',
  'profissional-teste',
  '(11) 99999-9999',
  '(11) 99999-9999',
  'free'
);

-- Verifique se foi inserido
SELECT * FROM professionals 
WHERE slug = 'profissional-teste';
