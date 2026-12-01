-- Script para executar diretamente no Supabase SQL Editor
-- Usa a função auth.admin_create_user() para criar usuário sem enviar email

-- 1. Criar usuário diretamente
SELECT auth.admin_create_user(
  'admin@safetybr.com',
  'Laranjeiras_777',
  'Profissional Teste',
  '{"is_test_user": true}'::jsonb
) AS user_id;

-- 2. Pegar o ID do usuário criado
WITH new_user AS (
  SELECT id FROM auth.users WHERE email = 'admin@safetybr.com' LIMIT 1
)

-- 3. Criar profissional associado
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

-- 4. Verificar criação
SELECT * FROM public.professionals WHERE slug = 'profissional-teste';
