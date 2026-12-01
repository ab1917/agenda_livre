-- Função para incrementar uso de forma consistente
-- Execute este SQL no Supabase Dashboard > SQL Editor

-- 1. Função para incrementar uso de agendamentos
CREATE OR REPLACE FUNCTION increment_appointment_usage(p_user_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
    current_limits RECORD;
BEGIN
    -- Buscar limites atuais
    SELECT * INTO current_limits
    FROM plan_limits 
    WHERE user_id = p_user_id
    ORDER BY updated_at DESC
    LIMIT 1;
    
    -- Se não encontrou limites, não incrementar
    IF current_limits IS NULL THEN
        RETURN FALSE;
    END IF;
    
    -- Incrementar uso de agendamentos
    UPDATE plan_limits 
    SET 
        appointments_used = COALESCE(appointments_used, 0) + 1,
        updated_at = NOW()
    WHERE id = current_limits.id;
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Função para incrementar uso de WhatsApp
CREATE OR REPLACE FUNCTION increment_whatsapp_usage(p_user_id UUID, p_count INTEGER DEFAULT 1)
RETURNS BOOLEAN AS $$
DECLARE
    current_limits RECORD;
BEGIN
    -- Buscar limites atuais
    SELECT * INTO current_limits
    FROM plan_limits 
    WHERE user_id = p_user_id
    ORDER BY updated_at DESC
    LIMIT 1;
    
    -- Se não encontrou limites, não incrementar
    IF current_limits IS NULL THEN
        RETURN FALSE;
    END IF;
    
    -- Incrementar uso de WhatsApp
    UPDATE plan_limits 
    SET 
        whatsapp_messages_used = COALESCE(whatsapp_messages_used, 0) + p_count,
        updated_at = NOW()
    WHERE id = current_limits.id;
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Função para sincronizar uso real com plan_limits
CREATE OR REPLACE FUNCTION sync_real_usage_to_plan_limits(p_user_id UUID)
RETURNS JSON AS $$
DECLARE
    current_limits RECORD;
    professional_record RECORD;
    real_appointments INTEGER := 0;
    real_whatsapp INTEGER := 0;
    cycle_start TIMESTAMP WITH TIME ZONE;
    cycle_end TIMESTAMP WITH TIME ZONE;
    result JSON;
BEGIN
    -- Buscar limites atuais
    SELECT * INTO current_limits
    FROM plan_limits 
    WHERE user_id = p_user_id
    ORDER BY updated_at DESC
    LIMIT 1;
    
    -- Se não encontrou limites, retornar erro
    IF current_limits IS NULL THEN
        RETURN json_build_object(
            'success', false,
            'error', 'No plan limits found for user'
        );
    END IF;
    
    -- Buscar professional_id
    SELECT * INTO professional_record
    FROM professionals
    WHERE user_id = p_user_id
    LIMIT 1;
    
    -- Definir período do ciclo
    cycle_start := current_limits.current_period_start;
    cycle_end := current_limits.current_period_end;
    
    -- Contar agendamentos reais no ciclo atual
    IF professional_record IS NOT NULL THEN
        SELECT COUNT(*) INTO real_appointments
        FROM appointments
        WHERE professional_id = professional_record.id
        AND created_at >= cycle_start
        AND created_at <= cycle_end;
        
        -- Contar mensagens WhatsApp reais no ciclo atual
        SELECT COUNT(*) INTO real_whatsapp
        FROM automation_logs
        WHERE professional_id = professional_record.id
        AND created_at >= cycle_start
        AND created_at <= cycle_end
        AND event_type IN ('confirmation', 'reminder', 'whatsapp_message_sent');
    END IF;
    
    -- Atualizar plan_limits com dados reais
    UPDATE plan_limits 
    SET 
        appointments_used = real_appointments,
        whatsapp_messages_used = real_whatsapp,
        updated_at = NOW()
    WHERE id = current_limits.id;
    
    -- Retornar resultado
    result := json_build_object(
        'success', true,
        'user_id', p_user_id,
        'cycle_start', cycle_start,
        'cycle_end', cycle_end,
        'appointments_before', current_limits.appointments_used,
        'appointments_after', real_appointments,
        'whatsapp_before', current_limits.whatsapp_messages_used,
        'whatsapp_after', real_whatsapp,
        'updated_at', NOW()
    );
    
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Função para obter métricas unificadas
CREATE OR REPLACE FUNCTION get_unified_dashboard_metrics(p_user_id UUID)
RETURNS JSON AS $$
DECLARE
    plan_limits_record RECORD;
    subscription_record RECORD;
    professional_record RECORD;
    appointments_count INTEGER := 0;
    whatsapp_count INTEGER := 0;
    clients_count INTEGER := 0;
    services_count INTEGER := 0;
    cycle_start TIMESTAMP WITH TIME ZONE;
    cycle_end TIMESTAMP WITH TIME ZONE;
    days_used INTEGER := 0;
    days_remaining INTEGER := 0;
    total_days INTEGER := 0;
    progress_percentage INTEGER := 0;
    result JSON;
BEGIN
    -- Buscar plan_limits mais recente
    SELECT * INTO plan_limits_record
    FROM plan_limits 
    WHERE user_id = p_user_id
    ORDER BY updated_at DESC
    LIMIT 1;
    
    -- Buscar assinatura ativa
    SELECT s.*, p.code as plan_code, p.name as plan_name
    INTO subscription_record
    FROM subscriptions s
    LEFT JOIN plans p ON s.plan_id = p.id
    WHERE s.user_id = p_user_id
    AND s.status = 'active'
    ORDER BY s.created_at DESC
    LIMIT 1;
    
    -- Buscar professional_id
    SELECT * INTO professional_record
    FROM professionals
    WHERE user_id = p_user_id
    LIMIT 1;
    
    -- Se não encontrou plan_limits, usar dados padrão
    IF plan_limits_record IS NULL THEN
        cycle_start := date_trunc('month', NOW());
        cycle_end := date_trunc('month', NOW()) + interval '1 month' - interval '1 day';
    ELSE
        cycle_start := plan_limits_record.current_period_start;
        cycle_end := plan_limits_record.current_period_end;
    END IF;
    
    -- Calcular progresso do ciclo
    total_days := EXTRACT(DAY FROM (cycle_end - cycle_start));
    days_used := GREATEST(0, EXTRACT(DAY FROM (NOW() - cycle_start)));
    days_remaining := GREATEST(0, EXTRACT(DAY FROM (cycle_end - NOW())));
    progress_percentage := CASE 
        WHEN total_days > 0 THEN ROUND((days_used::NUMERIC / total_days::NUMERIC) * 100)
        ELSE 0 
    END;
    
    -- Contar dados reais se temos professional_id
    IF professional_record IS NOT NULL THEN
        -- Agendamentos no ciclo atual
        SELECT COUNT(*) INTO appointments_count
        FROM appointments
        WHERE professional_id = professional_record.id
        AND created_at >= cycle_start
        AND created_at <= cycle_end;
        
        -- Mensagens WhatsApp no ciclo atual
        SELECT COUNT(*) INTO whatsapp_count
        FROM automation_logs
        WHERE professional_id = professional_record.id
        AND created_at >= cycle_start
        AND created_at <= cycle_end
        AND event_type IN ('confirmation', 'reminder', 'whatsapp_message_sent');
        
        -- Serviços totais
        SELECT COUNT(*) INTO services_count
        FROM services
        WHERE professional_id = professional_record.id;
    END IF;
    
    -- Clientes totais
    SELECT COUNT(*) INTO clients_count
    FROM clients
    WHERE user_id = p_user_id;
    
    -- Montar resultado unificado
    result := json_build_object(
        'billing_cycle', json_build_object(
            'start', cycle_start,
            'end', cycle_end,
            'days_used', days_used,
            'days_remaining', days_remaining,
            'total_days', total_days,
            'progress_percentage', progress_percentage,
            'is_active', (NOW() >= cycle_start AND NOW() <= cycle_end)
        ),
        'usage', json_build_object(
            'appointments', json_build_object(
                'used', COALESCE(plan_limits_record.appointments_used, appointments_count),
                'real_count', appointments_count,
                'limit', COALESCE(plan_limits_record.appointments_limit, 100),
                'remaining', GREATEST(0, COALESCE(plan_limits_record.appointments_limit, 100) - COALESCE(plan_limits_record.appointments_used, appointments_count)),
                'percentage', CASE 
                    WHEN COALESCE(plan_limits_record.appointments_limit, 100) > 0 
                    THEN ROUND((COALESCE(plan_limits_record.appointments_used, appointments_count)::NUMERIC / COALESCE(plan_limits_record.appointments_limit, 100)::NUMERIC) * 100)
                    ELSE 0 
                END
            ),
            'whatsapp', json_build_object(
                'used', COALESCE(plan_limits_record.whatsapp_messages_used, whatsapp_count),
                'real_count', whatsapp_count,
                'limit', COALESCE(plan_limits_record.whatsapp_messages_limit, 500),
                'remaining', GREATEST(0, COALESCE(plan_limits_record.whatsapp_messages_limit, 500) - COALESCE(plan_limits_record.whatsapp_messages_used, whatsapp_count)),
                'percentage', CASE 
                    WHEN COALESCE(plan_limits_record.whatsapp_messages_limit, 500) > 0 
                    THEN ROUND((COALESCE(plan_limits_record.whatsapp_messages_used, whatsapp_count)::NUMERIC / COALESCE(plan_limits_record.whatsapp_messages_limit, 500)::NUMERIC) * 100)
                    ELSE 0 
                END
            ),
            'clients', json_build_object(
                'total', clients_count,
                'limit', COALESCE(plan_limits_record.clients_limit, 1000),
                'remaining', GREATEST(0, COALESCE(plan_limits_record.clients_limit, 1000) - clients_count),
                'percentage', CASE 
                    WHEN COALESCE(plan_limits_record.clients_limit, 1000) > 0 
                    THEN ROUND((clients_count::NUMERIC / COALESCE(plan_limits_record.clients_limit, 1000)::NUMERIC) * 100)
                    ELSE 0 
                END
            ),
            'services', json_build_object(
                'total', services_count,
                'limit', COALESCE(plan_limits_record.services_limit, 50),
                'remaining', GREATEST(0, COALESCE(plan_limits_record.services_limit, 50) - services_count),
                'percentage', CASE 
                    WHEN COALESCE(plan_limits_record.services_limit, 50) > 0 
                    THEN ROUND((services_count::NUMERIC / COALESCE(plan_limits_record.services_limit, 50)::NUMERIC) * 100)
                    ELSE 0 
                END
            )
        ),
        'subscription', json_build_object(
            'plan_code', COALESCE(subscription_record.plan_code, 'FREE'),
            'plan_name', COALESCE(subscription_record.plan_name, 'Plano Gratuito'),
            'status', COALESCE(subscription_record.status, 'active'),
            'is_active', COALESCE(subscription_record.status = 'active', true)
        ),
        'metadata', json_build_object(
            'last_updated', NOW(),
            'data_source', 'unified_function',
            'plan_limits_id', plan_limits_record.id,
            'professional_id', professional_record.id
        )
    );
    
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. Conceder permissões
GRANT EXECUTE ON FUNCTION increment_appointment_usage(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION increment_whatsapp_usage(UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION sync_real_usage_to_plan_limits(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_unified_dashboard_metrics(UUID) TO authenticated;

-- 6. Conceder permissões para anon
GRANT EXECUTE ON FUNCTION get_unified_dashboard_metrics(UUID) TO anon;

-- 7. Verificar se as funções foram criadas
SELECT 
    routine_name as function_name,
    routine_type as type
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name IN (
    'increment_appointment_usage',
    'increment_whatsapp_usage',
    'sync_real_usage_to_plan_limits',
    'get_unified_dashboard_metrics'
)
ORDER BY routine_name;