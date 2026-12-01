-- Correção das Funções para Sistema de Bloqueio por Atraso de Pagamento
-- Execute este SQL no Supabase Dashboard > SQL Editor

-- 1. Remover funções existentes que podem ter conflito
DROP FUNCTION IF EXISTS check_payment_overdue_status(UUID);
DROP FUNCTION IF EXISTS is_feature_blocked(UUID, TEXT);
DROP FUNCTION IF EXISTS get_user_plan_limits(UUID);
DROP FUNCTION IF EXISTS log_payment_notification(UUID, TEXT, INTEGER);

-- 2. Função para verificar status de atraso de pagamento
CREATE OR REPLACE FUNCTION check_payment_overdue_status(user_id UUID)
RETURNS JSON AS $$
DECLARE
    subscription_record RECORD;
    days_overdue INTEGER := 0;
    is_overdue BOOLEAN := false;
    is_blocked BOOLEAN := false;
    show_warning BOOLEAN := false;
    grace_period INTEGER := 5;
BEGIN
    -- Buscar assinatura do usuário
    SELECT * INTO subscription_record
    FROM subscriptions 
    WHERE subscriptions.user_id = check_payment_overdue_status.user_id
    AND status = 'active'
    ORDER BY created_at DESC
    LIMIT 1;
    
    -- Se não encontrou assinatura, retornar sem bloqueio
    IF subscription_record IS NULL THEN
        RETURN json_build_object(
            'is_overdue', false,
            'days_overdue', 0,
            'is_blocked', false,
            'show_warning', false,
            'grace_period_remaining', 0
        );
    END IF;
    
    -- Calcular dias de atraso
    IF subscription_record.current_period_end < NOW() THEN
        days_overdue := EXTRACT(DAY FROM (NOW() - subscription_record.current_period_end))::INTEGER;
        is_overdue := true;
        
        -- Verificar se deve mostrar aviso (1+ dias)
        IF days_overdue >= 1 THEN
            show_warning := true;
        END IF;
        
        -- Verificar se deve bloquear (5+ dias)
        IF days_overdue >= grace_period THEN
            is_blocked := true;
        END IF;
    END IF;
    
    RETURN json_build_object(
        'is_overdue', is_overdue,
        'days_overdue', days_overdue,
        'is_blocked', is_blocked,
        'show_warning', show_warning,
        'grace_period_remaining', GREATEST(0, grace_period - days_overdue),
        'current_period_end', subscription_record.current_period_end,
        'subscription_status', subscription_record.status
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Função para verificar se uma funcionalidade está bloqueada
CREATE OR REPLACE FUNCTION is_feature_blocked(user_id UUID, feature_name TEXT)
RETURNS BOOLEAN AS $$
DECLARE
    payment_status JSON;
    is_blocked BOOLEAN := false;
BEGIN
    -- Obter status de pagamento
    payment_status := check_payment_overdue_status(user_id);
    
    -- Verificar se está bloqueado
    is_blocked := (payment_status->>'is_blocked')::BOOLEAN;
    
    -- Log da tentativa de acesso se estiver bloqueado
    IF is_blocked THEN
        INSERT INTO payment_blocked_access_logs (
            user_id, 
            feature_name, 
            days_overdue,
            blocked_at
        ) VALUES (
            is_feature_blocked.user_id,
            is_feature_blocked.feature_name,
            (payment_status->>'days_overdue')::INTEGER,
            NOW()
        );
    END IF;
    
    RETURN is_blocked;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Função para obter limites do plano do usuário
CREATE OR REPLACE FUNCTION get_user_plan_limits(user_id UUID)
RETURNS JSON AS $$
DECLARE
    plan_limits_record RECORD;
BEGIN
    -- Buscar limites do plano do usuário
    SELECT * INTO plan_limits_record
    FROM plan_limits 
    WHERE plan_limits.user_id = get_user_plan_limits.user_id
    ORDER BY created_at DESC
    LIMIT 1;
    
    -- Se não encontrou, retornar limites padrão
    IF plan_limits_record IS NULL THEN
        RETURN json_build_object(
            'appointments_limit', 50,
            'appointments_used', 0,
            'clients_limit', 100,
            'services_limit', 10,
            'whatsapp_messages_limit', 100,
            'whatsapp_messages_used', 0
        );
    END IF;
    
    RETURN json_build_object(
        'appointments_limit', plan_limits_record.appointments_limit,
        'appointments_used', plan_limits_record.appointments_used,
        'clients_limit', plan_limits_record.clients_limit,
        'services_limit', plan_limits_record.services_limit,
        'whatsapp_messages_limit', plan_limits_record.whatsapp_messages_limit,
        'whatsapp_messages_used', plan_limits_record.whatsapp_messages_used,
        'current_period_start', plan_limits_record.current_period_start,
        'current_period_end', plan_limits_record.current_period_end
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. Função para registrar notificação de pagamento
CREATE OR REPLACE FUNCTION log_payment_notification(
    user_id UUID,
    notification_type TEXT,
    days_overdue INTEGER
)
RETURNS BOOLEAN AS $$
DECLARE
    template_record RECORD;
BEGIN
    -- Buscar template da notificação
    SELECT * INTO template_record
    FROM payment_notification_templates
    WHERE template_type = notification_type
    AND payment_notification_templates.days_overdue = log_payment_notification.days_overdue
    AND is_active = true
    LIMIT 1;
    
    -- Se encontrou template, registrar log
    IF template_record IS NOT NULL THEN
        INSERT INTO payment_notification_logs (
            user_id,
            template_id,
            notification_type,
            days_overdue,
            status
        ) VALUES (
            log_payment_notification.user_id,
            template_record.id,
            log_payment_notification.notification_type,
            log_payment_notification.days_overdue,
            'sent'
        );
        
        RETURN true;
    END IF;
    
    RETURN false;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. Conceder permissões para as funções
GRANT EXECUTE ON FUNCTION check_payment_overdue_status(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION is_feature_blocked(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_plan_limits(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION log_payment_notification(UUID, TEXT, INTEGER) TO authenticated;

-- 7. Conceder permissões para anon (usuários não autenticados)
GRANT EXECUTE ON FUNCTION check_payment_overdue_status(UUID) TO anon;
GRANT EXECUTE ON FUNCTION is_feature_blocked(UUID, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION get_user_plan_limits(UUID) TO anon;

-- 8. Verificar se as funções foram criadas (resultado será exibido)
SELECT 
    routine_name as function_name,
    routine_type as type,
    data_type as return_type
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name IN (
    'check_payment_overdue_status',
    'is_feature_blocked', 
    'get_user_plan_limits',
    'log_payment_notification'
)
ORDER BY routine_name;