-- Script SQL para limpar definitivamente os plan_limits duplicados
-- Usuário: 612985af-b040-4c72-8d78-ccbe038973b1

-- 1. Verificar situação atual
SELECT 
    id,
    plan_id,
    user_id,
    appointments_limit,
    appointments_used,
    whatsapp_messages_limit,
    whatsapp_messages_used,
    current_period_start,
    current_period_end,
    created_at
FROM plan_limits 
WHERE user_id = '612985af-b040-4c72-8d78-ccbe038973b1'
ORDER BY created_at DESC;

-- 2. Identificar o melhor plano (maior limite de agendamentos)
WITH best_plan AS (
    SELECT id
    FROM plan_limits 
    WHERE user_id = '612985af-b040-4c72-8d78-ccbe038973b1'
    ORDER BY appointments_limit DESC, created_at DESC
    LIMIT 1
)
SELECT 
    pl.id,
    pl.appointments_limit,
    pl.created_at,
    CASE WHEN bp.id IS NOT NULL THEN 'MANTER' ELSE 'REMOVER' END as acao
FROM plan_limits pl
LEFT JOIN best_plan bp ON pl.id = bp.id
WHERE pl.user_id = '612985af-b040-4c72-8d78-ccbe038973b1'
ORDER BY pl.appointments_limit DESC, pl.created_at DESC;

-- 3. REMOVER os planos duplicados (manter apenas o melhor)
-- CUIDADO: Esta operação é irreversível!
DELETE FROM plan_limits 
WHERE user_id = '612985af-b040-4c72-8d78-ccbe038973b1'
AND id NOT IN (
    SELECT id
    FROM plan_limits 
    WHERE user_id = '612985af-b040-4c72-8d78-ccbe038973b1'
    ORDER BY appointments_limit DESC, created_at DESC
    LIMIT 1
);

-- 4. Atualizar o plano restante com período ativo correto
UPDATE plan_limits 
SET 
    current_period_start = NOW(),
    current_period_end = NOW() + INTERVAL '30 days'
WHERE user_id = '612985af-b040-4c72-8d78-ccbe038973b1';

-- 5. Verificação final
SELECT 
    id,
    plan_id,
    appointments_limit,
    appointments_used,
    whatsapp_messages_limit,
    whatsapp_messages_used,
    current_period_start,
    current_period_end,
    CASE 
        WHEN NOW() BETWEEN current_period_start AND current_period_end 
        THEN 'ATIVO' 
        ELSE 'INATIVO' 
    END as status
FROM plan_limits 
WHERE user_id = '612985af-b040-4c72-8d78-ccbe038973b1'
ORDER BY created_at DESC;

-- 6. Verificar contagem final
SELECT 
    COUNT(*) as total_plan_limits,
    COUNT(CASE WHEN NOW() BETWEEN current_period_start AND current_period_end THEN 1 END) as planos_ativos
FROM plan_limits 
WHERE user_id = '612985af-b040-4c72-8d78-ccbe038973b1';