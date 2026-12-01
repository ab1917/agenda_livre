-- Script para inserir registros de plan_limits faltantes
-- Este script deve ser executado diretamente no SQL Editor do Supabase

-- 1. Primeiro, vamos verificar quais usuários não têm plan_limits
SELECT 
  p.user_id,
  p.name,
  p.plan,
  CASE WHEN pl.user_id IS NULL THEN 'SEM PLAN_LIMITS' ELSE 'TEM PLAN_LIMITS' END as status
FROM professionals p
LEFT JOIN plan_limits pl ON p.user_id = pl.user_id
ORDER BY status DESC, p.name;

-- 2. Buscar um plan_id válido para usar
SELECT id, name FROM plans LIMIT 1;

-- 3. Inserir plan_limits para usuários que não têm
-- IMPORTANTE: Substitua 'PLAN_ID_AQUI' pelo ID encontrado na query acima

INSERT INTO plan_limits (
  plan_id,
  user_id,
  appointments_limit,
  appointments_used,
  clients_limit,
  services_limit,
  whatsapp_messages_limit,
  whatsapp_messages_used,
  current_period_start,
  current_period_end,
  created_at,
  updated_at
)
SELECT 
  'b4f04513-47e3-4d78-824a-4cd59019f2f6'::uuid as plan_id, -- ID do plano Start encontrado
  p.user_id,
  CASE 
    WHEN p.plan = 'premium' THEN 400
    WHEN p.plan = 'basic' THEN 200
    ELSE 50
  END as appointments_limit,
  0 as appointments_used,
  CASE 
    WHEN p.plan = 'premium' THEN 500
    WHEN p.plan = 'basic' THEN 300
    ELSE 100
  END as clients_limit,
  CASE 
    WHEN p.plan = 'premium' THEN 100
    WHEN p.plan = 'basic' THEN 50
    ELSE 10
  END as services_limit,
  CASE 
    WHEN p.plan = 'premium' THEN 500
    WHEN p.plan = 'basic' THEN 300
    ELSE 100
  END as whatsapp_messages_limit,
  0 as whatsapp_messages_used,
  NOW() as current_period_start,
  NOW() + INTERVAL '30 days' as current_period_end,
  NOW() as created_at,
  NOW() as updated_at
FROM professionals p
LEFT JOIN plan_limits pl ON p.user_id = pl.user_id
WHERE pl.user_id IS NULL;

-- 4. Verificar se os registros foram criados
SELECT 
  pl.*,
  p.name,
  p.plan
FROM plan_limits pl
JOIN professionals p ON pl.user_id = p.user_id
ORDER BY pl.created_at DESC;

-- 5. Contar total de registros
SELECT 
  COUNT(*) as total_professionals,
  COUNT(pl.user_id) as total_plan_limits,
  COUNT(*) - COUNT(pl.user_id) as faltando
FROM professionals p
LEFT JOIN plan_limits pl ON p.user_id = pl.user_id;