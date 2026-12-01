-- Script SQL simples para inserir profissional de teste
INSERT INTO professionals (user_id, name, slug, phone, whatsapp_number, plan)
VALUES (
  '00000000-0000-0000-0000-000000000000', -- Substitua por user_id real
  'Profissional Teste',
  'profissional-teste',
  '(11) 99999-9999',
  '(11) 99999-9999',
  'free'
);

SELECT * FROM professionals WHERE slug = 'profissional-teste';
