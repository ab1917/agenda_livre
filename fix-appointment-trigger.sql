-- ============================================================================
-- CORREÇÃO: Trigger para incrementar appointments_used corretamente
-- ============================================================================

-- Função corrigida que busca o user_id do professional
CREATE OR REPLACE FUNCTION increment_appointments_used()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user_id UUID;
BEGIN
    -- Buscar user_id do professional
    SELECT user_id INTO v_user_id
    FROM professionals
    WHERE id = NEW.professional_id;
    
    -- Se encontrou o user_id, incrementar contador
    IF v_user_id IS NOT NULL AND NEW.status != 'cancelled' THEN
        UPDATE plan_limits
        SET 
            appointments_used = appointments_used + 1,
            updated_at = NOW()
        WHERE user_id = v_user_id
        AND NOW() BETWEEN current_period_start AND current_period_end;
        
        RAISE NOTICE 'Incrementado appointments_used para user_id %', v_user_id;
    END IF;
    
    RETURN NEW;
END;
$$;

-- Função corrigida para decrementar
CREATE OR REPLACE FUNCTION decrement_appointments_used()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user_id UUID;
BEGIN
    -- Buscar user_id do professional
    SELECT user_id INTO v_user_id
    FROM professionals
    WHERE id = NEW.professional_id;
    
    -- Decrementar apenas se mudou de não-cancelado para cancelado
    IF v_user_id IS NOT NULL AND OLD.status != 'cancelled' AND NEW.status = 'cancelled' THEN
        UPDATE plan_limits
        SET 
            appointments_used = GREATEST(0, appointments_used - 1),
            updated_at = NOW()
        WHERE user_id = v_user_id
        AND NOW() BETWEEN current_period_start AND current_period_end;
        
        RAISE NOTICE 'Decrementado appointments_used para user_id %', v_user_id;
    END IF;
    
    RETURN NEW;
END;
$$;

-- Recriar triggers
DROP TRIGGER IF EXISTS trigger_increment_appointments_used ON appointments;
CREATE TRIGGER trigger_increment_appointments_used
AFTER INSERT ON appointments
FOR EACH ROW
EXECUTE FUNCTION increment_appointments_used();

DROP TRIGGER IF EXISTS trigger_decrement_appointments_used ON appointments;
CREATE TRIGGER trigger_decrement_appointments_used
AFTER UPDATE ON appointments
FOR EACH ROW
WHEN (OLD.status IS DISTINCT FROM NEW.status)
EXECUTE FUNCTION decrement_appointments_used();

-- Verificar se as triggers foram criadas
SELECT 
    trigger_name,
    event_manipulation,
    event_object_table,
    action_statement
FROM information_schema.triggers
WHERE trigger_name IN ('trigger_increment_appointments_used', 'trigger_decrement_appointments_used')
ORDER BY trigger_name;
