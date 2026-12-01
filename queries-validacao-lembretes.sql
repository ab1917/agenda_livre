-- ============================================
-- Queries de Validação: Lembretes por Plano
-- Data: 21/02/2026
-- ============================================

-- 1. VERIFICAR PLANOS DOS PROFISSIONAIS
-- ============================================
SELECT 
  id,
  name,
  email,
  COALESCE(plan, 'free') as plan,
  created_at,
  CASE 
    WHEN plan IS NULL THEN '⚠️ NULL (será tratado como FREE)'
    WHEN plan = 'free' THEN '❌ FREE - Lembretes BLOQUEADOS'
    WHEN plan IN ('start', 'pro', 'super_plus') THEN '✅ ' || UPPER(plan) || ' - Lembretes PERMITIDOS'
    ELSE '⚠️ INVÁLIDO - Será tratado como FREE'
  END as status_lembretes
FROM professionals
ORDER BY 
  CASE 
    WHEN plan = 'free' OR plan IS NULL THEN 1
    WHEN plan = 'start' THEN 2
    WHEN plan = 'pro' THEN 3
    WHEN plan = 'super_plus' THEN 4
    ELSE 5
  END,
  name;

-- 2. CONTAR PROFISSIONAIS POR PLANO
-- ============================================
SELECT 
  COALESCE(plan, 'free') as plan,
  COUNT(*) as total,
  CASE 
    WHEN COALESCE(plan, 'free') = 'free' THEN '❌ Lembretes bloqueados'
    ELSE '✅ Lembretes permitidos'
  END as status
FROM professionals
GROUP BY COALESCE(plan, 'free')
ORDER BY 
  CASE COALESCE(plan, 'free')
    WHEN 'free' THEN 1
    WHEN 'start' THEN 2
    WHEN 'pro' THEN 3
    WHEN 'super_plus' THEN 4
    ELSE 5
  END;

-- 3. VERIFICAR AGENDAMENTOS CONFIRMADOS (Candidatos a receber lembretes)
-- ============================================
SELECT 
  a.id as appointment_id,
  a.client_name,
  a.appointment_date,
  a.appointment_time,
  a.status,
  p.name as professional_name,
  COALESCE(p.plan, 'free') as plan,
  CASE 
    WHEN COALESCE(p.plan, 'free') = 'free' THEN '❌ Lembrete será BLOQUEADO'
    ELSE '✅ Lembrete será ENVIADO'
  END as acao_esperada,
  EXTRACT(EPOCH FROM (
    (a.appointment_date + a.appointment_time::time) - NOW()
  )) / 3600 as horas_ate_agendamento
FROM appointments a
JOIN professionals p ON p.id = a.professional_id
WHERE a.status = 'confirmed'
  AND a.appointment_date >= CURRENT_DATE
  AND a.appointment_date <= CURRENT_DATE + INTERVAL '7 days'
ORDER BY a.appointment_date, a.appointment_time;

-- 4. VERIFICAR LEMBRETES ENVIADOS NAS ÚLTIMAS 24H
-- ============================================
SELECT 
  created_at,
  event_type,
  professional_id,
  status,
  event_data->>'plan' as plan,
  event_data->>'client_name' as client_name,
  event_data->>'hours_before' as hours_before,
  CASE 
    WHEN event_type = 'reminder_sent' THEN '✅ Enviado'
    WHEN event_type = 'reminder_blocked_by_plan' THEN '❌ Bloqueado'
    ELSE event_type
  END as resultado
FROM automation_logs
WHERE event_type IN ('reminder_sent', 'reminder_blocked_by_plan')
  AND created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- 5. ESTATÍSTICAS DE LEMBRETES POR PLANO (Últimos 7 dias)
-- ============================================
SELECT 
  event_data->>'plan' as plan,
  event_type,
  COUNT(*) as total,
  MIN(created_at) as primeiro,
  MAX(created_at) as ultimo
FROM automation_logs
WHERE event_type IN ('reminder_sent', 'reminder_blocked_by_plan')
  AND created_at > NOW() - INTERVAL '7 days'
GROUP BY event_data->>'plan', event_type
ORDER BY 
  CASE event_data->>'plan'
    WHEN 'free' THEN 1
    WHEN 'start' THEN 2
    WHEN 'pro' THEN 3
    WHEN 'super_plus' THEN 4
    ELSE 5
  END,
  event_type;

-- 6. VERIFICAR PROFISSIONAIS SEM PLANO DEFINIDO
-- ============================================
SELECT 
  id,
  name,
  email,
  plan,
  created_at,
  '⚠️ Será tratado como FREE - Lembretes bloqueados' as aviso
FROM professionals
WHERE plan IS NULL OR plan = '';

-- 7. VERIFICAR PROFISSIONAIS COM PLANO INVÁLIDO
-- ============================================
SELECT 
  id,
  name,
  email,
  plan,
  created_at,
  '⚠️ Plano inválido - Será tratado como FREE' as aviso
FROM professionals
WHERE plan IS NOT NULL 
  AND plan != ''
  AND plan NOT IN ('free', 'start', 'pro', 'super_plus');

-- 8. ATUALIZAR PLANOS NULL PARA FREE (Se necessário)
-- ============================================
-- ATENÇÃO: Descomente apenas se quiser executar
-- UPDATE professionals 
-- SET plan = 'free' 
-- WHERE plan IS NULL OR plan = '';

-- 9. NORMALIZAR PLANOS PARA LOWERCASE (Se necessário)
-- ============================================
-- ATENÇÃO: Descomente apenas se quiser executar
-- UPDATE professionals 
-- SET plan = LOWER(plan) 
-- WHERE plan IS NOT NULL;

-- 10. CRIAR PROFISSIONAL DE TESTE - PLANO FREE
-- ============================================
-- ATENÇÃO: Descomente apenas se quiser criar dados de teste
/*
INSERT INTO professionals (
  name,
  email,
  plan,
  phone,
  address
) VALUES (
  'Teste FREE - Lembretes Bloqueados',
  'teste.free@agendalivre.com',
  'free',
  '79999999991',
  'Endereço Teste'
) RETURNING id, name, plan;
*/

-- 11. CRIAR PROFISSIONAL DE TESTE - PLANO START
-- ============================================
-- ATENÇÃO: Descomente apenas se quiser criar dados de teste
/*
INSERT INTO professionals (
  name,
  email,
  plan,
  phone,
  address
) VALUES (
  'Teste START - Lembretes Permitidos',
  'teste.start@agendalivre.com',
  'start',
  '79999999992',
  'Endereço Teste'
) RETURNING id, name, plan;
*/

-- 12. VERIFICAR CONFIGURAÇÕES DE LEMBRETE ATIVAS
-- ============================================
SELECT 
  rs.id,
  rs.professional_id,
  p.name as professional_name,
  COALESCE(p.plan, 'free') as plan,
  rs.is_active,
  rs.reminder_times,
  CASE 
    WHEN COALESCE(p.plan, 'free') = 'free' THEN '❌ Lembretes serão bloqueados'
    ELSE '✅ Lembretes serão enviados'
  END as status
FROM reminder_settings rs
JOIN professionals p ON p.id = rs.professional_id
WHERE rs.is_active = true
ORDER BY p.plan, p.name;

-- 13. VERIFICAR ÚLTIMAS EXECUÇÕES DO WORKFLOW
-- ============================================
SELECT 
  created_at,
  event_type,
  status,
  COUNT(*) as total
FROM automation_logs
WHERE created_at > NOW() - INTERVAL '24 hours'
GROUP BY created_at::date, event_type, status
ORDER BY created_at DESC;

-- 14. BUSCAR ERROS RECENTES
-- ============================================
SELECT 
  created_at,
  event_type,
  status,
  event_data,
  metadata
FROM automation_logs
WHERE status = 'error'
  AND created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- 15. VERIFICAR PROFISSIONAL ESPECÍFICO (Tassiane - do contexto)
-- ============================================
SELECT 
  p.id,
  p.name,
  p.email,
  COALESCE(p.plan, 'free') as plan,
  p.phone,
  p.address,
  CASE 
    WHEN COALESCE(p.plan, 'free') = 'free' THEN '❌ Lembretes BLOQUEADOS'
    ELSE '✅ Lembretes PERMITIDOS'
  END as status_lembretes,
  (SELECT COUNT(*) FROM appointments WHERE professional_id = p.id AND status = 'confirmed') as agendamentos_confirmados,
  (SELECT COUNT(*) FROM automation_logs WHERE professional_id = p.id AND event_type = 'reminder_sent' AND created_at > NOW() - INTERVAL '7 days') as lembretes_enviados_7d
FROM professionals p
WHERE p.email ILIKE '%tassiane%' OR p.name ILIKE '%tassiane%'
ORDER BY p.created_at DESC;

-- ============================================
-- QUERIES PARA MONITORAMENTO CONTÍNUO
-- ============================================

-- 16. DASHBOARD: Resumo Geral
-- ============================================
SELECT 
  'Total Profissionais' as metrica,
  COUNT(*)::text as valor
FROM professionals
UNION ALL
SELECT 
  'Profissionais FREE (Bloqueados)',
  COUNT(*)::text
FROM professionals
WHERE COALESCE(plan, 'free') = 'free'
UNION ALL
SELECT 
  'Profissionais START+ (Permitidos)',
  COUNT(*)::text
FROM professionals
WHERE COALESCE(plan, 'free') IN ('start', 'pro', 'super_plus')
UNION ALL
SELECT 
  'Lembretes Enviados (24h)',
  COUNT(*)::text
FROM automation_logs
WHERE event_type = 'reminder_sent'
  AND created_at > NOW() - INTERVAL '24 hours'
UNION ALL
SELECT 
  'Lembretes Bloqueados (24h)',
  COUNT(*)::text
FROM automation_logs
WHERE event_type = 'reminder_blocked_by_plan'
  AND created_at > NOW() - INTERVAL '24 hours';

-- 17. MONITORAR TAXA DE BLOQUEIO
-- ============================================
SELECT 
  DATE(created_at) as data,
  COUNT(*) FILTER (WHERE event_type = 'reminder_sent') as enviados,
  COUNT(*) FILTER (WHERE event_type = 'reminder_blocked_by_plan') as bloqueados,
  ROUND(
    100.0 * COUNT(*) FILTER (WHERE event_type = 'reminder_blocked_by_plan') / 
    NULLIF(COUNT(*), 0), 
    2
  ) as taxa_bloqueio_pct
FROM automation_logs
WHERE event_type IN ('reminder_sent', 'reminder_blocked_by_plan')
  AND created_at > NOW() - INTERVAL '7 days'
GROUP BY DATE(created_at)
ORDER BY data DESC;
