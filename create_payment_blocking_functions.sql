-- Função para verificar se usuário está bloqueado por atraso
CREATE OR REPLACE FUNCTION check_payment_overdue_status(p_user_id UUID)
RETURNS TABLE (
    is_overdue BOOLEAN,
    days_past_due INTEGER,
    is_blocked BOOLEAN,
    should_show_warning BOOLEAN,
    next_billing_date TIMESTAMP WITH TIME ZONE,
    grace_period_end TIMESTAMP WITH TIME ZONE,
    plan_name TEXT,
    amount INTEGER
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_subscription RECORD;
    v_plan_limits RECORD;
    v_billing_date TIMESTAMP WITH TIME ZONE;
    v_days_overdue INTEGER;
    v_grace_period_days INTEGER := 5;
    v_warning_threshold_days INTEGER := 1;
BEGIN
    -- Buscar assinatura ativa
    SELECT * INTO v_subscription
    FROM subscriptions 
    WHERE user_id = p_user_id AND status = 'active'
    ORDER BY created_at DESC
    LIMIT 1;
    
    -- Se não há assinatura ativa, não há atraso
    IF v_subscription IS NULL THEN
        RETURN QUERY SELECT 
            false, 0, false, false, 
            NULL::TIMESTAMP WITH TIME ZONE, 
            NULL::TIMESTAMP WITH TIME ZONE,
            'Plano Gratuito'::TEXT, 
            0::INTEGER;
        RETURN;
    END IF;
    
    -- Buscar plan_limits mais recente
    SELECT * INTO v_plan_limits
    FROM plan_limits 
    WHERE user_id = p_user_id
    ORDER BY created_at DESC
    LIMIT 1;
    
    -- Determinar data de cobrança
    v_billing_date := COALESCE(
        v_subscription.current_period_end,
        v_plan_limits.current_period_end
    );
    
    -- Se não há data de cobrança, não há atraso
    IF v_billing_date IS NULL THEN
        RETURN QUERY SELECT 
            false, 0, false, false, 
            NULL::TIMESTAMP WITH TIME ZONE, 
            NULL::TIMESTAMP WITH TIME ZONE,
            'Plano Atual'::TEXT,
            7990::INTEGER;
        RETURN;
    END IF;
    
    -- Calcular dias de atraso
    v_days_overdue := GREATEST(0, EXTRACT(DAY FROM (NOW() - v_billing_date))::INTEGER);
    
    -- Retornar status
    RETURN QUERY SELECT 
        (v_days_overdue > 0)::BOOLEAN as is_overdue,
        v_days_overdue as days_past_due,
        (v_days_overdue > v_grace_period_days)::BOOLEAN as is_blocked,
        (v_days_overdue >= v_warning_threshold_days)::BOOLEAN as should_show_warning,
        v_billing_date as next_billing_date,
        (v_billing_date + INTERVAL '1 day' * v_grace_period_days) as grace_period_end,
        'Plano Atual'::TEXT as plan_name,
        7990::INTEGER as amount;
END;
$$;

-- Função para verificar se uma funcionalidade está bloqueada
CREATE OR REPLACE FUNCTION is_feature_blocked(p_user_id UUID, p_feature TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_overdue_status RECORD;
    v_blocked_features TEXT[] := ARRAY['appointments', 'whatsapp', 'clients', 'services', 'premium_features'];
BEGIN
    -- Verificar status de atraso
    SELECT * INTO v_overdue_status
    FROM check_payment_overdue_status(p_user_id)
    LIMIT 1;
    
    -- Se não há dados ou não está bloqueado, permitir acesso
    IF v_overdue_status IS NULL OR NOT v_overdue_status.is_blocked THEN
        RETURN false;
    END IF;
    
    -- Verificar se a funcionalidade está na lista de bloqueadas
    RETURN p_feature = ANY(v_blocked_features);
END;
$$;

-- Comentários nas funções
COMMENT ON FUNCTION check_payment_overdue_status(UUID) IS 'Verifica o status de atraso de pagamento de um usuário';
COMMENT ON FUNCTION is_feature_blocked(UUID, TEXT) IS 'Verifica se uma funcionalidade está bloqueada por atraso de pagamento';