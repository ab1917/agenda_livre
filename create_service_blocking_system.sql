-- =====================================================
-- SISTEMA DE BLOQUEIO DE SERVIÇOS POR ATRASO DE PAGAMENTO
-- Agenda Livre - Sistema de Cobrança e Bloqueio
-- =====================================================

-- Função para verificar se uma assinatura está bloqueada por atraso
CREATE OR REPLACE FUNCTION is_subscription_blocked_by_overdue(user_uuid UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    subscription_record RECORD;
    days_overdue INTEGER;
BEGIN
    -- Buscar a assinatura mais recente do usuário
    SELECT * INTO subscription_record
    FROM subscriptions
    WHERE user_id = user_uuid
    ORDER BY created_at DESC
    LIMIT 1;
    
    -- Se não há assinatura, permitir acesso (usuário free)
    IF subscription_record IS NULL THEN
        RETURN FALSE;
    END IF;
    
    -- Se assinatura está ativa, não bloquear
    IF subscription_record.status = 'active' THEN
        RETURN FALSE;
    END IF;
    
    -- Se assinatura está cancelada ou em trial, não bloquear
    IF subscription_record.status IN ('canceled', 'trialing') THEN
        RETURN FALSE;
    END IF;
    
    -- Calcular dias de atraso para assinaturas vencidas
    IF subscription_record.status IN ('past_due', 'unpaid') AND subscription_record.current_period_end IS NOT NULL THEN
        days_overdue := EXTRACT(DAY FROM (NOW() - subscription_record.current_period_end::timestamp));
        
        -- Bloquear após 5 dias de atraso
        IF days_overdue > 5 THEN
            RETURN TRUE;
        END IF;
    END IF;
    
    RETURN FALSE;
END;
$$;

-- Função para obter detalhes do bloqueio de assinatura
CREATE OR REPLACE FUNCTION get_subscription_block_details(user_uuid UUID)
RETURNS TABLE(
    is_blocked BOOLEAN,
    reason TEXT,
    days_overdue INTEGER,
    blocked_since TIMESTAMP WITH TIME ZONE,
    subscription_status TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    subscription_record RECORD;
    calculated_days_overdue INTEGER := 0;
    calculated_blocked_since TIMESTAMP WITH TIME ZONE;
    is_user_blocked BOOLEAN := FALSE;
    block_reason TEXT := NULL;
BEGIN
    -- Buscar a assinatura mais recente do usuário
    SELECT * INTO subscription_record
    FROM subscriptions
    WHERE user_id = user_uuid
    ORDER BY created_at DESC
    LIMIT 1;
    
    -- Se não há assinatura, usuário está liberado
    IF subscription_record IS NULL THEN
        RETURN QUERY SELECT FALSE, 'Usuário sem assinatura (acesso free)'::TEXT, 0, NULL::TIMESTAMP WITH TIME ZONE, 'free'::TEXT;
        RETURN;
    END IF;
    
    -- Verificar status da assinatura
    CASE subscription_record.status
        WHEN 'active' THEN
            block_reason := 'Assinatura ativa';
            
        WHEN 'trialing' THEN
            block_reason := 'Período de teste';
            
        WHEN 'canceled' THEN
            block_reason := 'Assinatura cancelada';
            
        WHEN 'past_due', 'unpaid' THEN
            IF subscription_record.current_period_end IS NOT NULL THEN
                calculated_days_overdue := EXTRACT(DAY FROM (NOW() - subscription_record.current_period_end::timestamp));
                
                IF calculated_days_overdue > 5 THEN
                    is_user_blocked := TRUE;
                    block_reason := 'Pagamento em atraso há mais de 5 dias';
                    calculated_blocked_since := subscription_record.current_period_end + INTERVAL '5 days';
                ELSE
                    block_reason := 'Pagamento em atraso (período de carência)';
                END IF;
            ELSE
                block_reason := 'Assinatura com status ' || subscription_record.status;
            END IF;
            
        ELSE
            block_reason := 'Status de assinatura desconhecido: ' || subscription_record.status;
    END CASE;
    
    RETURN QUERY SELECT 
        is_user_blocked,
        block_reason,
        calculated_days_overdue,
        calculated_blocked_since,
        subscription_record.status;
END;
$$;

-- Função para verificar acesso a serviços específicos
CREATE OR REPLACE FUNCTION check_service_access(
    user_uuid UUID,
    service_type TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    is_blocked BOOLEAN;
    block_details RECORD;
    service_message TEXT;
BEGIN
    -- Verificar se usuário está bloqueado
    SELECT * INTO block_details
    FROM get_subscription_block_details(user_uuid)
    LIMIT 1;
    
    is_blocked := block_details.is_blocked;
    
    -- Definir mensagem específica do serviço
    CASE service_type
        WHEN 'appointment' THEN
            IF is_blocked THEN
                service_message := 'Agendamentos bloqueados por atraso no pagamento. Regularize sua assinatura para continuar.';
            ELSE
                service_message := 'Agendamentos liberados.';
            END IF;
            
        WHEN 'payment' THEN
            IF is_blocked THEN
                service_message := 'Processamento de pagamentos bloqueado por atraso na assinatura.';
            ELSE
                service_message := 'Processamento de pagamentos liberado.';
            END IF;
            
        WHEN 'whatsapp' THEN
            IF is_blocked THEN
                service_message := 'Envio de mensagens WhatsApp bloqueado por atraso no pagamento.';
            ELSE
                service_message := 'Envio de mensagens WhatsApp liberado.';
            END IF;
            
        ELSE
            service_message := 'Serviço não reconhecido.';
    END CASE;
    
    RETURN json_build_object(
        'allowed', NOT is_blocked,
        'blocked', is_blocked,
        'reason', block_details.reason,
        'days_overdue', block_details.days_overdue,
        'blocked_since', block_details.blocked_since,
        'subscription_status', block_details.subscription_status,
        'service_type', service_type,
        'message', service_message
    );
END;
$$;

-- Função específica para verificar se pode criar agendamentos
CREATE OR REPLACE FUNCTION can_create_appointment(user_uuid UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN NOT is_subscription_blocked_by_overdue(user_uuid);
END;
$$;

-- Função específica para verificar se pode processar pagamentos
CREATE OR REPLACE FUNCTION can_process_payment(user_uuid UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN NOT is_subscription_blocked_by_overdue(user_uuid);
END;
$$;

-- Função específica para verificar se pode enviar WhatsApp
CREATE OR REPLACE FUNCTION can_send_whatsapp_message(user_uuid UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN NOT is_subscription_blocked_by_overdue(user_uuid);
END;
$$;

-- Tabela para log de tentativas de acesso bloqueadas
CREATE TABLE IF NOT EXISTS service_block_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    service_type TEXT NOT NULL,
    blocked_reason TEXT,
    days_overdue INTEGER,
    attempted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    user_agent TEXT,
    ip_address INET
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_service_block_logs_user_id ON service_block_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_service_block_logs_attempted_at ON service_block_logs(attempted_at);
CREATE INDEX IF NOT EXISTS idx_service_block_logs_service_type ON service_block_logs(service_type);

-- Função para registrar tentativas de acesso bloqueadas
CREATE OR REPLACE FUNCTION log_blocked_attempt(
    user_uuid UUID,
    service_type TEXT,
    user_agent TEXT DEFAULT NULL,
    ip_address INET DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    block_details RECORD;
BEGIN
    -- Obter detalhes do bloqueio
    SELECT * INTO block_details
    FROM get_subscription_block_details(user_uuid)
    LIMIT 1;
    
    -- Registrar tentativa de acesso
    INSERT INTO service_block_logs (
        user_id,
        service_type,
        blocked_reason,
        days_overdue,
        user_agent,
        ip_address
    ) VALUES (
        user_uuid,
        service_type,
        block_details.reason,
        block_details.days_overdue,
        user_agent,
        ip_address
    );
END;
$$;

-- Políticas RLS para a tabela de logs
ALTER TABLE service_block_logs ENABLE ROW LEVEL SECURITY;

-- Política para permitir que usuários vejam apenas seus próprios logs
CREATE POLICY "Users can view their own block logs" ON service_block_logs
    FOR SELECT USING (auth.uid() = user_id);

-- Política para permitir inserção de logs (para o sistema)
CREATE POLICY "System can insert block logs" ON service_block_logs
    FOR INSERT WITH CHECK (true);

-- Trigger para atualizar automaticamente o status de bloqueio quando assinatura muda
CREATE OR REPLACE FUNCTION update_subscription_block_status()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    -- Se o status mudou para ativo, limpar logs de bloqueio antigos
    IF NEW.status = 'active' AND (OLD.status IS NULL OR OLD.status != 'active') THEN
        -- Opcional: limpar logs antigos ou marcar como resolvidos
        -- DELETE FROM service_block_logs WHERE user_id = NEW.user_id AND attempted_at < NOW() - INTERVAL '30 days';
        NULL; -- Por enquanto, apenas manter os logs para auditoria
    END IF;
    
    RETURN NEW;
END;
$$;

-- Criar trigger na tabela subscriptions
DROP TRIGGER IF EXISTS trigger_update_subscription_block_status ON subscriptions;
CREATE TRIGGER trigger_update_subscription_block_status
    AFTER UPDATE OF status ON subscriptions
    FOR EACH ROW
    EXECUTE FUNCTION update_subscription_block_status();

-- Comentários para documentação
COMMENT ON FUNCTION is_subscription_blocked_by_overdue(UUID) IS 'Verifica se uma assinatura está bloqueada por atraso de pagamento (mais de 5 dias)';
COMMENT ON FUNCTION get_subscription_block_details(UUID) IS 'Retorna detalhes completos sobre o status de bloqueio de uma assinatura';
COMMENT ON FUNCTION check_service_access(UUID, TEXT) IS 'Verifica acesso a serviços específicos (appointment, payment, whatsapp)';
COMMENT ON FUNCTION can_create_appointment(UUID) IS 'Verifica se o usuário pode criar novos agendamentos';
COMMENT ON FUNCTION can_process_payment(UUID) IS 'Verifica se o usuário pode processar pagamentos';
COMMENT ON FUNCTION can_send_whatsapp_message(UUID) IS 'Verifica se o usuário pode enviar mensagens WhatsApp';
COMMENT ON FUNCTION log_blocked_attempt(UUID, TEXT, TEXT, INET) IS 'Registra tentativas de acesso bloqueadas para auditoria';
COMMENT ON TABLE service_block_logs IS 'Log de tentativas de acesso a serviços bloqueados por atraso de pagamento';

-- Mensagem de sucesso
DO $$
BEGIN
    RAISE NOTICE '✅ Sistema de bloqueio de serviços criado com sucesso!';
    RAISE NOTICE '📋 Funcionalidades implementadas:';
    RAISE NOTICE '   • Bloqueio automático após 5 dias de atraso';
    RAISE NOTICE '   • Verificação de permissões para agendamentos';
    RAISE NOTICE '   • Verificação de permissões para pagamentos';
    RAISE NOTICE '   • Verificação de permissões para WhatsApp';
    RAISE NOTICE '   • Sistema de logs para auditoria';
    RAISE NOTICE '   • Triggers automáticos no banco de dados';
END $$;