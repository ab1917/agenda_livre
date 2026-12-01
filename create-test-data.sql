-- Script SQL para criar dados de teste para o sistema de agendamento

-- 1. Inserir um usuário de teste (se não existir)
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, created_at, updated_at)
VALUES (
  '550e8400-e29b-41d4-a716-446655440000',
  'teste@agendalivre.com',
  crypt('senha123', gen_salt('bf')),
  NOW(),
  NOW(),
  NOW()
) ON CONFLICT (email) DO NOTHING;

-- 2. Inserir um profissional de teste
INSERT INTO professionals (
  id,
  user_id,
  name,
  email,
  phone,
  address,
  bio,
  slug,
  is_active,
  created_at,
  updated_at
) VALUES (
  '660e8400-e29b-41d4-a716-446655440000',
  '550e8400-e29b-41d4-a716-446655440000',
  'Dr. João Silva',
  'teste@agendalivre.com',
  '(11) 99999-9999',
  'Rua das Flores, 123 - São Paulo, SP',
  'Profissional especializado em consultas gerais com mais de 10 anos de experiência.',
  'dr-joao-silva',
  true,
  NOW(),
  NOW()
) ON CONFLICT (slug) DO NOTHING;

-- 3. Inserir serviços de teste
INSERT INTO services (
  id,
  professional_id,
  name,
  description,
  duration,
  price,
  is_active,
  created_at,
  updated_at
) VALUES 
(
  '770e8400-e29b-41d4-a716-446655440000',
  '660e8400-e29b-41d4-a716-446655440000',
  'Consulta Geral',
  'Consulta médica geral para avaliação e diagnóstico.',
  60,
  150.00,
  true,
  NOW(),
  NOW()
),
(
  '880e8400-e29b-41d4-a716-446655440000',
  '660e8400-e29b-41d4-a716-446655440000',
  'Consulta de Retorno',
  'Consulta de acompanhamento e reavaliação.',
  30,
  80.00,
  true,
  NOW(),
  NOW()
),
(
  '990e8400-e29b-41d4-a716-446655440000',
  '660e8400-e29b-41d4-a716-446655440000',
  'Exame Preventivo',
  'Exame preventivo completo com orientações.',
  45,
  120.00,
  true,
  NOW(),
  NOW()
)
ON CONFLICT (id) DO NOTHING;

-- 4. Inserir configurações de disponibilidade (Segunda a Sexta)
INSERT INTO availability_slots (
  id,
  professional_id,
  day_of_week,
  start_time,
  end_time,
  duration,
  is_active,
  created_at,
  updated_at
) VALUES 
-- Segunda-feira (1)
(
  'aa0e8400-e29b-41d4-a716-446655440001',
  '660e8400-e29b-41d4-a716-446655440000',
  1,
  '08:00',
  '12:00',
  30,
  true,
  NOW(),
  NOW()
),
(
  'aa0e8400-e29b-41d4-a716-446655440002',
  '660e8400-e29b-41d4-a716-446655440000',
  1,
  '14:00',
  '18:00',
  30,
  true,
  NOW(),
  NOW()
),
-- Terça-feira (2)
(
  'aa0e8400-e29b-41d4-a716-446655440003',
  '660e8400-e29b-41d4-a716-446655440000',
  2,
  '08:00',
  '12:00',
  30,
  true,
  NOW(),
  NOW()
),
(
  'aa0e8400-e29b-41d4-a716-446655440004',
  '660e8400-e29b-41d4-a716-446655440000',
  2,
  '14:00',
  '18:00',
  30,
  true,
  NOW(),
  NOW()
),
-- Quarta-feira (3)
(
  'aa0e8400-e29b-41d4-a716-446655440005',
  '660e8400-e29b-41d4-a716-446655440000',
  3,
  '08:00',
  '12:00',
  30,
  true,
  NOW(),
  NOW()
),
(
  'aa0e8400-e29b-41d4-a716-446655440006',
  '660e8400-e29b-41d4-a716-446655440000',
  3,
  '14:00',
  '18:00',
  30,
  true,
  NOW(),
  NOW()
),
-- Quinta-feira (4)
(
  'aa0e8400-e29b-41d4-a716-446655440007',
  '660e8400-e29b-41d4-a716-446655440000',
  4,
  '08:00',
  '12:00',
  30,
  true,
  NOW(),
  NOW()
),
(
  'aa0e8400-e29b-41d4-a716-446655440008',
  '660e8400-e29b-41d4-a716-446655440000',
  4,
  '14:00',
  '18:00',
  30,
  true,
  NOW(),
  NOW()
),
-- Sexta-feira (5)
(
  'aa0e8400-e29b-41d4-a716-446655440009',
  '660e8400-e29b-41d4-a716-446655440000',
  5,
  '08:00',
  '12:00',
  30,
  true,
  NOW(),
  NOW()
),
(
  'aa0e8400-e29b-41d4-a716-446655440010',
  '660e8400-e29b-41d4-a716-446655440000',
  5,
  '14:00',
  '18:00',
  30,
  true,
  NOW(),
  NOW()
)
ON CONFLICT (id) DO NOTHING;

-- 5. Inserir alguns agendamentos de exemplo para hoje
INSERT INTO appointments (
  id,
  professional_id,
  service_id,
  client_name,
  client_phone,
  client_email,
  appointment_date,
  appointment_time,
  duration,
  total_price,
  status,
  notes,
  created_at,
  updated_at
) VALUES 
(
  'bb0e8400-e29b-41d4-a716-446655440001',
  '660e8400-e29b-41d4-a716-446655440000',
  '770e8400-e29b-41d4-a716-446655440000',
  'Maria Santos',
  '(11) 88888-8888',
  'maria@email.com',
  CURRENT_DATE,
  '09:00',
  60,
  150.00,
  'confirmed',
  'Primeira consulta',
  NOW(),
  NOW()
),
(
  'bb0e8400-e29b-41d4-a716-446655440002',
  '660e8400-e29b-41d4-a716-446655440000',
  '880e8400-e29b-41d4-a716-446655440000',
  'Pedro Oliveira',
  '(11) 77777-7777',
  'pedro@email.com',
  CURRENT_DATE,
  '15:00',
  30,
  80.00,
  'pending',
  'Retorno para exames',
  NOW(),
  NOW()
)
ON CONFLICT (id) DO NOTHING;

-- 6. Verificar se os dados foram inseridos corretamente
SELECT 'Profissionais criados:' as info, COUNT(*) as total FROM professionals WHERE slug = 'dr-joao-silva';
SELECT 'Serviços criados:' as info, COUNT(*) as total FROM services WHERE professional_id = '660e8400-e29b-41d4-a716-446655440000';
SELECT 'Slots de disponibilidade:' as info, COUNT(*) as total FROM availability_slots WHERE professional_id = '660e8400-e29b-41d4-a716-446655440000';
SELECT 'Agendamentos para hoje:' as info, COUNT(*) as total FROM appointments WHERE professional_id = '660e8400-e29b-41d4-a716-446655440000' AND appointment_date = CURRENT_DATE;

-- Mostrar URL de teste
SELECT 'URL de teste: http://localhost:5174/booking/dr-joao-silva' as url_teste;