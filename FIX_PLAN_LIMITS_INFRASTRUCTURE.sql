-- ============================================================================
-- SCRIPT: Correção da Infraestrutura de Limites de Planos
-- Data: 21/02/2026
-- Objetivo: Implementar verificação e controle de limites de uso por plano
-- ============================================================================

-- IMPORTANTE: Execute este script no SQL Editor do Supabase
-- Este script é IDEMPOTENTE (pode ser executado múltiplas vezes sem problemas)

-- ============================================================================
-- PARTE 1: ADICIONAR CAMPOS FALTANTES NA TABELA plan_limits
-- ============================================================================

-- Adicionar campo services_used (contador de serviços criados)
ALTER TABLE plan_limits 
ADD COLUMN IF NOT EXISTS services_used INTEGER DEFAULT 0;

-- Adicionar campo payments_limit (limite de pagamentos por mês)
ALTER TABLE plan_limits 
ADD COLUMN IF NOT EXISTS payments_limit INTEGER DEFAULT 0;

-- Adicionar campo payments_used (contador de pagamentos processados)
ALTER TABLE plan_limits 
ADD COLUMN IF NOT EXISTS payments_used INTEGER DEFAULT 0;

-- Adicionar comentários explicativos
COMMENT ON COLUMN plan_limits.services_used IS 'Contador de serviços criados no período atual';
COMMENT ON COLUMN plan_limits.payments_limit IS 'Limite de pagamentos que podem ser processados no período';
COMMENT ON COLUMN plan_limits.payments_used IS 'Contador de pagamentos processados no período atual';

-- ============================================================================
-- PARTE 2: CRIAR ÍNDICES PARA MELHORAR PERFORMANCE
-- ============================================================================

-- Índice para buscar limites do usuário no período atual
-- Removido o WHERE com NOW() pois não é IMMUTABLE
CREATE INDEX IF NOT EXISTS idx_plan_limits_user_period 
ON plan_limits(user_id, current_period_start, current_period_end);

-- Índice para buscar por plan_id
CREATE INDEX IF NOT EXISTS idx_plan_limits_plan_id 
ON plan_limits(plan_id);

-- Índice para buscar períodos ativos (sem predicado WHERE)
CREATE INDEX IF NOT EXISTS idx_plan_limits_period_end 
ON plan_limits(current_period_end DESC);

-- ============================================================================
-- PARTE 3: ATUALIZAR LIMITES EXISTENTES BASEADO NO PLANO
-- ============================================================================

-- Atualizar limites de pagamentos para registros existentes
-- FREE: 10 pagamentos/mês
-- START: 100 pagamentos/mês  
-- PRO: 400 pagamentos/mês
-- SUPER_PLUS: Ilimitado (0 = ilimitado)

UPDATE plan_limits pl
SET 
    payments_limit = CASE 
        WHEN p.code = 'FREE' THEN 10
        WHEN p.code = 'START' THEN 100
        WHEN p.code = 'PRO' THEN 400
        WHEN p.code = 'SUPER_PLUS' THEN 0
        ELSE 10
    END,
    services_used = 0,
    payments_used = 0,
    updated_at = NOW()
FROM plans p
WHERE pl.plan_id = p.id
AND pl.payments_limit IS NULL;

-- ============================================================================
-- PARTE 4: REESCREVER FUNÇÃO can_create_appointment
-- ============================================================================

-- Remover função antiga
DROP FUNCTION IF EXISTS can_create_appointment(UUID);

-- Criar nova função que verifica ATRASO + LIMITE
CREATE OR REPLACE FUNCTION can_create_appointment(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_used INTEGER;
    v_limit INTEGER;
    v_is_blocked BOOLEAN;
BEGIN
    -- 1. Verificar se está bloqueado por atraso de pagamento
    SELECT is_subscription_blocked_by_overdue(p_user_id) INTO v_is_blocked;
    
    IF v_is_blocked THEN
        RAISE NOTICE 'Usuário % bloqueado por atraso de pagamento', p_user_id;
        RETURN FALSE;
    END IF;
    
    -- 2. Buscar limites do período atual
    SELECT 
        COALESCE(appointments_used, 0),
        COALESCE(appointments_limit, 10)
    INTO v_used, v_limit
    FROM plan_limits
    WHERE user_id = p_user_id
    AND NOW() BETWEEN current_period_start AND current_period_end
    ORDER BY created_at DESC
    LIMIT 1;
    
    -- 3. Se não encontrou registro, usar limite padrão FREE (10)
    IF v_limit IS NULL THEN
        RAISE NOTICE 'Nenhum plan_limit encontrado para usuário %, usando limite padrão FREE (10)', p_user_id;
        v_limit := 10;
        v_used := 0;
    END IF;
    
    -- 4. Se limite = 0, é ilimitado (SUPER_PLUS)
    IF v_limit = 0 THEN
        RAISE NOTICE 'Usuário % tem plano ilimitado', p_user_id;
        RETURN TRUE;
    END IF;
    
    -- 5. Verificar se ainda tem disponível
    IF v_used >= v_limit THEN
        RAISE NOTICE 'Usuário % atingiu limite: %/%', p_user_id, v_used, v_limit;
        RETURN FALSE;
    END IF;
    
    RAISE NOTICE 'Usuário % pode criar agendamento: %/%', p_user_id, v_used, v_limit;
    RETURN TRUE;
END;
$$;

-- Adicionar comentário
COMMENT ON FUNCTION can_create_appointment IS 'Verifica se o usuário pode criar um novo agendamento baseado em atraso de pagamento e limite do plano';

-- ============================================================================
-- PARTE 5: CRIAR FUNÇÃO can_create_service
-- ============================================================================

CREATE OR REPLACE FUNCTION can_create_service(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_used INTEGER;
    v_limit INTEGER;
    v_is_blocked BOOLEAN;
BEGIN
    -- 1. Verificar se está bloqueado por atraso de pagamento
    SELECT is_subscription_blocked_by_overdue(p_user_id) INTO v_is_blocked;
    
    IF v_is_blocked THEN
        RAISE NOTICE 'Usuário % bloqueado por atraso de pagamento', p_user_id;
        RETURN FALSE;
    END IF;
    
    -- 2. Buscar limites do período atual
    SELECT 
        COALESCE(services_used, 0),
        COALESCE(services_limit, 3)
    INTO v_used, v_limit
    FROM plan_limits
    WHERE user_id = p_user_id
    AND NOW() BETWEEN current_period_start AND current_period_end
    ORDER BY created_at DESC
    LIMIT 1;
    
    -- 3. Se não encontrou registro, usar limite padrão FREE (3)
    IF v_limit IS NULL THEN
        RAISE NOTICE 'Nenhum plan_limit encontrado para usuário %, usando limite padrão FREE (3)', p_user_id;
        v_limit := 3;
        v_used := 0;
    END IF;
    
    -- 4. Se limite = 0, é ilimitado (SUPER_PLUS)
    IF v_limit = 0 THEN
        RAISE NOTICE 'Usuário % tem serviços ilimitados', p_user_id;
        RETURN TRUE;
    END IF;
    
    -- 5. Verificar se ainda tem disponível
    IF v_used >= v_limit THEN
        RAISE NOTICE 'Usuário % atingiu limite de serviços: %/%', p_user_id, v_used, v_limit;
        RETURN FALSE;
    END IF;
    
    RAISE NOTICE 'Usuário % pode criar serviço: %/%', p_user_id, v_used, v_limit;
    RETURN TRUE;
END;
$$;

COMMENT ON FUNCTION can_create_service IS 'Verifica se o usuário pode criar um novo serviço baseado em atraso de pagamento e limite do plano';

-- ============================================================================
-- PARTE 6: REESCREVER FUNÇÃO can_process_payment
-- ============================================================================

-- Remover função antiga
DROP FUNCTION IF EXISTS can_process_payment(UUID);

-- Criar nova função que verifica ATRASO + LIMITE
CREATE OR REPLACE FUNCTION can_process_payment(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_used INTEGER;
    v_limit INTEGER;
    v_is_blocked BOOLEAN;
BEGIN
    -- 1. Verificar se está bloqueado por atraso de pagamento
    SELECT is_subscription_blocked_by_overdue(p_user_id) INTO v_is_blocked;
    
    IF v_is_blocked THEN
        RAISE NOTICE 'Usuário % bloqueado por atraso de pagamento', p_user_id;
        RETURN FALSE;
    END IF;
    
    -- 2. Buscar limites do período atual
    SELECT 
        COALESCE(payments_used, 0),
        COALESCE(payments_limit, 10)
    INTO v_used, v_limit
    FROM plan_limits
    WHERE user_id = p_user_id
    AND NOW() BETWEEN current_period_start AND current_period_end
    ORDER BY created_at DESC
    LIMIT 1;
    
    -- 3. Se não encontrou registro, usar limite padrão FREE (10)
    IF v_limit IS NULL THEN
        RAISE NOTICE 'Nenhum plan_limit encontrado para usuário %, usando limite padrão FREE (10)', p_user_id;
        v_limit := 10;
        v_used := 0;
    END IF;
    
    -- 4. Se limite = 0, é ilimitado (SUPER_PLUS)
    IF v_limit = 0 THEN
        RAISE NOTICE 'Usuário % tem pagamentos ilimitados', p_user_id;
        RETURN TRUE;
    END IF;
    
    -- 5. Verificar se ainda tem disponível
    IF v_used >= v_limit THEN
        RAISE NOTICE 'Usuário % atingiu limite de pagamentos: %/%', p_user_id, v_used, v_limit;
        RETURN FALSE;
    END IF;
    
    RAISE NOTICE 'Usuário % pode processar pagamento: %/%', p_user_id, v_used, v_limit;
    RETURN TRUE;
END;
$$;

COMMENT ON FUNCTION can_process_payment IS 'Verifica se o usuário pode processar um novo pagamento baseado em atraso de pagamento e limite do plano';

-- ============================================================================
-- PARTE 7: CRIAR TRIGGERS PARA INCREMENTAR CONTADORES AUTOMATICAMENTE
-- ============================================================================

-- 7.1 TRIGGER: Incrementar appointments_used quando agendamento é criado
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION increment_appointments_used()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Incrementar contador apenas se o agendamento não foi cancelado
    IF NEW.status != 'cancelled' THEN
        UPDATE plan_limits
        SET 
            appointments_used = appointments_used + 1,
            updated_at = NOW()
        WHERE user_id = NEW.professional_id
        AND NOW() BETWEEN current_period_start AND current_period_end;
        
        RAISE NOTICE 'Incrementado appointments_used para usuário %', NEW.professional_id;
    END IF;
    
    RETURN NEW;
END;
$$;

-- Remover trigger se já existir
DROP TRIGGER IF EXISTS trigger_increment_appointments_used ON appointments;

-- Criar trigger
CREATE TRIGGER trigger_increment_appointments_used
AFTER INSERT ON appointments
FOR EACH ROW
EXECUTE FUNCTION increment_appointments_used();

COMMENT ON FUNCTION increment_appointments_used IS 'Incrementa o contador de agendamentos quando um novo agendamento é criado';

-- 7.2 TRIGGER: Decrementar appointments_used quando agendamento é cancelado
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION decrement_appointments_used()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Decrementar apenas se mudou de não-cancelado para cancelado
    IF OLD.status != 'cancelled' AND NEW.status = 'cancelled' THEN
        UPDATE plan_limits
        SET 
            appointments_used = GREATEST(0, appointments_used - 1),
            updated_at = NOW()
        WHERE user_id = NEW.professional_id
        AND NOW() BETWEEN current_period_start AND current_period_end;
        
        RAISE NOTICE 'Decrementado appointments_used para usuário %', NEW.professional_id;
    END IF;
    
    RETURN NEW;
END;
$$;

-- Remover trigger se já existir
DROP TRIGGER IF EXISTS trigger_decrement_appointments_used ON appointments;

-- Criar trigger
CREATE TRIGGER trigger_decrement_appointments_used
AFTER UPDATE ON appointments
FOR EACH ROW
WHEN (OLD.status IS DISTINCT FROM NEW.status)
EXECUTE FUNCTION decrement_appointments_used();

COMMENT ON FUNCTION decrement_appointments_used IS 'Decrementa o contador de agendamentos quando um agendamento é cancelado';

-- 7.3 TRIGGER: Incrementar services_used quando serviço é criado
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION increment_services_used()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    UPDATE plan_limits
    SET 
        services_used = services_used + 1,
        updated_at = NOW()
    WHERE user_id = NEW.professional_id
    AND NOW() BETWEEN current_period_start AND current_period_end;
    
    RAISE NOTICE 'Incrementado services_used para usuário %', NEW.professional_id;
    
    RETURN NEW;
END;
$$;

-- Remover trigger se já existir
DROP TRIGGER IF EXISTS trigger_increment_services_used ON services;

-- Criar trigger
CREATE TRIGGER trigger_increment_services_used
AFTER INSERT ON services
FOR EACH ROW
EXECUTE FUNCTION increment_services_used();

COMMENT ON FUNCTION increment_services_used IS 'Incrementa o contador de serviços quando um novo serviço é criado';

-- 7.4 TRIGGER: Decrementar services_used quando serviço é deletado
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION decrement_services_used()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    UPDATE plan_limits
    SET 
        services_used = GREATEST(0, services_used - 1),
        updated_at = NOW()
    WHERE user_id = OLD.professional_id
    AND NOW() BETWEEN current_period_start AND current_period_end;
    
    RAISE NOTICE 'Decrementado services_used para usuário %', OLD.professional_id;
    
    RETURN OLD;
END;
$$;

-- Remover trigger se já existir
DROP TRIGGER IF EXISTS trigger_decrement_services_used ON services;

-- Criar trigger
CREATE TRIGGER trigger_decrement_services_used
AFTER DELETE ON services
FOR EACH ROW
EXECUTE FUNCTION decrement_services_used();

COMMENT ON FUNCTION decrement_services_used IS 'Decrementa o contador de serviços quando um serviço é deletado';

-- ============================================================================
-- PARTE 8: CRIAR FUNÇÃO PARA RESETAR CONTADORES NO INÍCIO DO CICLO
-- ============================================================================

CREATE OR REPLACE FUNCTION reset_plan_limits_counters(p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Resetar contadores quando inicia novo período
    UPDATE plan_limits
    SET 
        appointments_used = 0,
        services_used = 0,
        payments_used = 0,
        whatsapp_messages_used = 0,
        updated_at = NOW()
    WHERE user_id = p_user_id
    AND current_period_end < NOW();
    
    RAISE NOTICE 'Contadores resetados para usuário %', p_user_id;
END;
$$;

COMMENT ON FUNCTION reset_plan_limits_counters IS 'Reseta os contadores de uso quando um novo período de cobrança inicia';

-- ============================================================================
-- PARTE 9: CRIAR FUNÇÃO AUXILIAR PARA OBTER STATUS DE LIMITES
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
            'used', COALESCE(appointments_used, 0),
            'limit', COALESCE(appointments_limit, 10),
            'remaining', GREATEST(0, COALESCE(appointments_limit, 10) - COALESCE(appointments_used, 0)),
            'percentage', CASE 
                WHEN COALESCE(appointments_limit, 10) = 0 THEN 0
                ELSE ROUND((COALESCE(appointments_used, 0)::NUMERIC / COALESCE(appointments_limit, 10)::NUMERIC) * 100)
            END,
            'can_create', can_create_appointment(p_user_id)
        ),
        'services', json_build_object(
            'used', COALESCE(services_used, 0),
            'limit', COALESCE(services_limit, 3),
            'remaining', GREATEST(0, COALESCE(services_limit, 3) - COALESCE(services_used, 0)),
            'percentage', CASE 
                WHEN COALESCE(services_limit, 3) = 0 THEN 0
                ELSE ROUND((COALESCE(services_used, 0)::NUMERIC / COALESCE(services_limit, 3)::NUMERIC) * 100)
            END,
            'can_create', can_create_service(p_user_id)
        ),
        'payments', json_build_object(
            'used', COALESCE(payments_used, 0),
            'limit', COALESCE(payments_limit, 10),
            'remaining', GREATEST(0, COALESCE(payments_limit, 10) - COALESCE(payments_used, 0)),
            'percentage', CASE 
                WHEN COALESCE(payments_limit, 10) = 0 THEN 0
                ELSE ROUND((COALESCE(payments_used, 0)::NUMERIC / COALESCE(payments_limit, 10)::NUMERIC) * 100)
            END,
            'can_process', can_process_payment(p_user_id)
        ),
        'whatsapp', json_build_object(
            'used', COALESCE(whatsapp_messages_used, 0),
            'limit', COALESCE(whatsapp_messages_limit, 100),
            'remaining', GREATEST(0, COALESCE(whatsapp_messages_limit, 100) - COALESCE(whatsapp_messages_used, 0)),
            'percentage', CASE 
                WHEN COALESCE(whatsapp_messages_limit, 100) = 0 THEN 0
                ELSE ROUND((COALESCE(whatsapp_messages_used, 0)::NUMERIC / COALESCE(whatsapp_messages_limit, 100)::NUMERIC) * 100)
            END
        ),
        'period', json_build_object(
            'start', current_period_start,
            'end', current_period_end,
            'days_remaining', EXTRACT(DAY FROM (current_period_end - NOW()))
        )
    ) INTO v_result
    FROM plan_limits
    WHERE user_id = p_user_id
    AND NOW() BETWEEN current_period_start AND current_period_end
    ORDER BY created_at DESC
    LIMIT 1;
    
    RETURN COALESCE(v_result, '{}'::JSON);
END;
$$;

COMMENT ON FUNCTION get_plan_limits_status IS 'Retorna status completo dos limites do plano do usuário em formato JSON';

-- ============================================================================
-- PARTE 10: VERIFICAÇÃO E TESTES
-- ============================================================================

-- Verificar se as colunas foram adicionadas
DO $$
BEGIN
    RAISE NOTICE '=== VERIFICAÇÃO DE COLUNAS ===';
    
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'plan_limits' AND column_name = 'services_used'
    ) THEN
        RAISE NOTICE '✓ Coluna services_used existe';
    ELSE
        RAISE WARNING '✗ Coluna services_used NÃO existe';
    END IF;
    
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'plan_limits' AND column_name = 'payments_limit'
    ) THEN
        RAISE NOTICE '✓ Coluna payments_limit existe';
    ELSE
        RAISE WARNING '✗ Coluna payments_limit NÃO existe';
    END IF;
    
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'plan_limits' AND column_name = 'payments_used'
    ) THEN
        RAISE NOTICE '✓ Coluna payments_used existe';
    ELSE
        RAISE WARNING '✗ Coluna payments_used NÃO existe';
    END IF;
END $$;

-- Verificar se as funções foram criadas
DO $$
BEGIN
    RAISE NOTICE '=== VERIFICAÇÃO DE FUNÇÕES ===';
    
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'can_create_appointment') THEN
        RAISE NOTICE '✓ Função can_create_appointment existe';
    ELSE
        RAISE WARNING '✗ Função can_create_appointment NÃO existe';
    END IF;
    
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'can_create_service') THEN
        RAISE NOTICE '✓ Função can_create_service existe';
    ELSE
        RAISE WARNING '✗ Função can_create_service NÃO existe';
    END IF;
    
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'can_process_payment') THEN
        RAISE NOTICE '✓ Função can_process_payment existe';
    ELSE
        RAISE WARNING '✗ Função can_process_payment NÃO existe';
    END IF;
    
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'get_plan_limits_status') THEN
        RAISE NOTICE '✓ Função get_plan_limits_status existe';
    ELSE
        RAISE WARNING '✗ Função get_plan_limits_status NÃO existe';
    END IF;
END $$;

-- Verificar se os triggers foram criados
DO $$
BEGIN
    RAISE NOTICE '=== VERIFICAÇÃO DE TRIGGERS ===';
    
    IF EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trigger_increment_appointments_used') THEN
        RAISE NOTICE '✓ Trigger trigger_increment_appointments_used existe';
    ELSE
        RAISE WARNING '✗ Trigger trigger_increment_appointments_used NÃO existe';
    END IF;
    
    IF EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trigger_decrement_appointments_used') THEN
        RAISE NOTICE '✓ Trigger trigger_decrement_appointments_used existe';
    ELSE
        RAISE WARNING '✗ Trigger trigger_decrement_appointments_used NÃO existe';
    END IF;
    
    IF EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trigger_increment_services_used') THEN
        RAISE NOTICE '✓ Trigger trigger_increment_services_used existe';
    ELSE
        RAISE WARNING '✗ Trigger trigger_increment_services_used NÃO existe';
    END IF;
    
    IF EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trigger_decrement_services_used') THEN
        RAISE NOTICE '✓ Trigger trigger_decrement_services_used existe';
    ELSE
        RAISE WARNING '✗ Trigger trigger_decrement_services_used NÃO existe';
    END IF;
END $$;

-- ============================================================================
-- FIM DO SCRIPT
-- ============================================================================

-- Mensagem final
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'SCRIPT EXECUTADO COM SUCESSO!';
    RAISE NOTICE '========================================';
    RAISE NOTICE '';
    RAISE NOTICE 'Próximos passos:';
    RAISE NOTICE '1. Verificar os logs acima para confirmar que tudo foi criado';
    RAISE NOTICE '2. Testar as funções com: SELECT can_create_appointment(''user_id_aqui'');';
    RAISE NOTICE '3. Atualizar o código frontend para usar as novas funções';
    RAISE NOTICE '';
END $$;
