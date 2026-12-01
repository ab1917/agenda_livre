-- ============================================================================
-- SCRIPT: Complemento de Limites - WhatsApp e Pagamentos
-- DESCRIÇÃO: Adiciona função can_send_whatsapp_message e triggers de pagamento
-- DATA: 21/02/2026
-- AUTOR: Sistema de Limites
-- ============================================================================

-- ============================================================================
-- 1. FUNÇÃO: Verificar se pode enviar mensagem WhatsApp
-- ============================================================================

CREATE OR REPLACE FUNCTION can_send_whatsapp_message(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_limit INTEGER;
    v_used INTEGER;
    v_blocked BOOLEAN;
BEGIN
    -- Verificar se está bloqueado por atraso de pagamento
    SELECT is_subscription_blocked_by_overdue(p_user_id) INTO v_blocked;
    
    IF v_blocked THEN
        RETURN FALSE;
    END IF;
    
    -- Buscar limites e uso atual
    SELECT 
        pl.whatsapp_messages_limit,
        pl.whatsapp_messages_used
    INTO v_limit, v_used
    FROM plan_limits pl
    WHERE pl.user_id = p_user_id
    AND pl.current_period_end > NOW();
    
    -- Se não encontrou registro, não permitir
    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;
    
    -- Se limite é 0 ou NULL, considerar ilimitado
    IF v_limit IS NULL OR v_limit = 0 THEN
        RETURN TRUE;
    END IF;
    
    -- Verificar se ainda tem mensagens disponíveis
    RETURN (v_used < v_limit);
END;
$$;

COMMENT ON FUNCTION can_send_whatsapp_message(UUID) IS 'Verifica se o usuário pode enviar mensagens WhatsApp baseado no limite do plano';

-- ============================================================================
-- 2. TRIGGERS: Incrementar/Decrementar contador de mensagens WhatsApp
-- ============================================================================

-- Função para incrementar contador de mensagens WhatsApp
CREATE OR REPLACE FUNCTION increment_whatsapp_used()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_user_id UUID;
BEGIN
    -- Buscar user_id do profissional
    SELECT user_id INTO v_user_id
    FROM professionals
    WHERE id = NEW.professional_id;
    
    IF v_user_id IS NOT NULL THEN
        -- Incrementar contador
        UPDATE plan_limits
        SET whatsapp_messages_used = whatsapp_messages_used + 1,
            updated_at = NOW()
        WHERE user_id = v_user_id
        AND current_period_end > NOW();
        
        RAISE NOTICE 'WhatsApp usado incrementado para user_id: %', v_user_id;
    END IF;
    
    RETURN NEW;
END;
$$;

-- Trigger para incrementar quando mensagem WhatsApp é enviada
-- NOTA: Este trigger precisa ser aplicado na tabela que registra envios de WhatsApp
-- Se não houver tabela específica, considerar criar uma tabela whatsapp_messages_log

-- ============================================================================
-- 3. TRIGGERS: Incrementar contador de pagamentos quando confirmado
-- ============================================================================

-- Função para incrementar contador de pagamentos
CREATE OR REPLACE FUNCTION increment_payments_used()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_user_id UUID;
BEGIN
    -- Só incrementar se o pagamento foi confirmado/aprovado
    IF NEW.payment_status = 'approved' OR NEW.payment_status = 'paid' THEN
        -- Buscar user_id do profissional
        SELECT user_id INTO v_user_id
        FROM professionals
        WHERE id = NEW.professional_id;
        
        IF v_user_id IS NOT NULL THEN
            -- Incrementar contador
            UPDATE plan_limits
            SET payments_used = payments_used + 1,
                updated_at = NOW()
            WHERE user_id = v_user_id
            AND current_period_end > NOW();
            
            RAISE NOTICE 'Pagamento usado incrementado para user_id: %', v_user_id;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$;

-- Função para decrementar contador de pagamentos (quando cancelado/reembolsado)
CREATE OR REPLACE FUNCTION decrement_payments_used()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_user_id UUID;
BEGIN
    -- Só decrementar se o pagamento estava aprovado e foi cancelado/reembolsado
    IF OLD.payment_status IN ('approved', 'paid') 
       AND NEW.payment_status IN ('cancelled', 'refunded') THEN
        
        -- Buscar user_id do profissional
        SELECT user_id INTO v_user_id
        FROM professionals
        WHERE id = NEW.professional_id;
        
        IF v_user_id IS NOT NULL THEN
            -- Decrementar contador (não deixar negativo)
            UPDATE plan_limits
            SET payments_used = GREATEST(0, payments_used - 1),
                updated_at = NOW()
            WHERE user_id = v_user_id
            AND current_period_end > NOW();
            
            RAISE NOTICE 'Pagamento usado decrementado para user_id: %', v_user_id;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$;

-- Trigger para incrementar quando pagamento é confirmado
DROP TRIGGER IF EXISTS trigger_increment_payments_used ON appointments;
CREATE TRIGGER trigger_increment_payments_used
    AFTER UPDATE OF payment_status ON appointments
    FOR EACH ROW
    WHEN (NEW.payment_status IN ('approved', 'paid') 
          AND (OLD.payment_status IS NULL OR OLD.payment_status NOT IN ('approved', 'paid')))
    EXECUTE FUNCTION increment_payments_used();

-- Trigger para decrementar quando pagamento é cancelado/reembolsado
DROP TRIGGER IF EXISTS trigger_decrement_payments_used ON appointments;
CREATE TRIGGER trigger_decrement_payments_used
    AFTER UPDATE OF payment_status ON appointments
    FOR EACH ROW
    WHEN (OLD.payment_status IN ('approved', 'paid') 
          AND NEW.payment_status IN ('cancelled', 'refunded'))
    EXECUTE FUNCTION decrement_payments_used();

-- ============================================================================
-- 4. ATUALIZAR get_plan_limits_status para incluir WhatsApp corretamente
-- ============================================================================

CREATE OR REPLACE FUNCTION get_plan_limits_status(p_user_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_result JSON;
BEGIN
    SELECT json_build_object(
        'appointments', json_build_object(
            'used', pl.appointments_used,
            'limit', pl.appointments_limit,
            'remaining', GREATEST(0, pl.appointments_limit - pl.appointments_used),
            'percentage', CASE 
                WHEN pl.appointments_limit > 0 THEN 
                    ROUND((pl.appointments_used::NUMERIC / pl.appointments_limit::NUMERIC) * 100, 2)
                ELSE 0 
            END,
            'can_create', can_create_appointment(p_user_id)
        ),
        'services', json_build_object(
            'used', pl.services_used,
            'limit', pl.services_limit,
            'remaining', GREATEST(0, pl.services_limit - pl.services_used),
            'percentage', CASE 
                WHEN pl.services_limit > 0 THEN 
                    ROUND((pl.services_used::NUMERIC / pl.services_limit::NUMERIC) * 100, 2)
                ELSE 0 
            END,
            'can_create', can_create_service(p_user_id)
        ),
        'payments', json_build_object(
            'used', pl.payments_used,
            'limit', pl.payments_limit,
            'remaining', GREATEST(0, pl.payments_limit - pl.payments_used),
            'percentage', CASE 
                WHEN pl.payments_limit > 0 THEN 
                    ROUND((pl.payments_used::NUMERIC / pl.payments_limit::NUMERIC) * 100, 2)
                ELSE 0 
            END,
            'can_process', can_process_payment(p_user_id)
        ),
        'whatsapp', json_build_object(
            'used', pl.whatsapp_messages_used,
            'limit', pl.whatsapp_messages_limit,
            'remaining', GREATEST(0, pl.whatsapp_messages_limit - pl.whatsapp_messages_used),
            'percentage', CASE 
                WHEN pl.whatsapp_messages_limit > 0 THEN 
                    ROUND((pl.whatsapp_messages_used::NUMERIC / pl.whatsapp_messages_limit::NUMERIC) * 100, 2)
                ELSE 0 
            END,
            'can_send', can_send_whatsapp_message(p_user_id)
        ),
        'period', json_build_object(
            'start', pl.current_period_start,
            'end', pl.current_period_end,
            'days_remaining', EXTRACT(DAY FROM (pl.current_period_end - NOW()))
        )
    ) INTO v_result
    FROM plan_limits pl
    WHERE pl.user_id = p_user_id
    AND pl.current_period_end > NOW();
    
    RETURN COALESCE(v_result, '{}'::JSON);
END;
$$;

-- ============================================================================
-- 5. VERIFICAÇÃO: Testar se tudo foi criado corretamente
-- ============================================================================

DO $$
DECLARE
    v_test_result BOOLEAN;
BEGIN
    -- Testar função can_send_whatsapp_message
    RAISE NOTICE '=== TESTANDO FUNÇÕES CRIADAS ===';
    
    -- Verificar se função existe
    IF EXISTS (
        SELECT 1 FROM pg_proc 
        WHERE proname = 'can_send_whatsapp_message'
    ) THEN
        RAISE NOTICE '✓ Função can_send_whatsapp_message criada';
    ELSE
        RAISE EXCEPTION '✗ Função can_send_whatsapp_message NÃO foi criada';
    END IF;
    
    -- Verificar triggers
    IF EXISTS (
        SELECT 1 FROM pg_trigger 
        WHERE tgname = 'trigger_increment_payments_used'
    ) THEN
        RAISE NOTICE '✓ Trigger trigger_increment_payments_used criado';
    ELSE
        RAISE NOTICE '⚠ Trigger trigger_increment_payments_used NÃO foi criado';
    END IF;
    
    IF EXISTS (
        SELECT 1 FROM pg_trigger 
        WHERE tgname = 'trigger_decrement_payments_used'
    ) THEN
        RAISE NOTICE '✓ Trigger trigger_decrement_payments_used criado';
    ELSE
        RAISE NOTICE '⚠ Trigger trigger_decrement_payments_used NÃO foi criado';
    END IF;
    
    RAISE NOTICE '=== VERIFICAÇÃO CONCLUÍDA ===';
END $$;

-- ============================================================================
-- FIM DO SCRIPT
-- ============================================================================
