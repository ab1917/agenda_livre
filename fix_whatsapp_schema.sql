-- Fix WhatsApp Schema and Implement RLS
-- Execute este script no Supabase SQL Editor

-- 1. Ajustar tabela whatsapp_configs
-- Adicionar coluna webhook_url se não existir
ALTER TABLE whatsapp_configs 
ADD COLUMN IF NOT EXISTS webhook_url TEXT;

-- Remover coluna phone_number se existir (não deveria estar aqui)
ALTER TABLE whatsapp_configs 
DROP COLUMN IF EXISTS phone_number;

-- 2. Recriar tabela automation_logs com estrutura correta
-- Primeiro, fazer backup se houver dados
CREATE TABLE IF NOT EXISTS automation_logs_backup AS 
SELECT * FROM automation_logs;

-- Dropar e recriar a tabela automation_logs
DROP TABLE IF EXISTS automation_logs;

CREATE TABLE automation_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    instance_name TEXT NOT NULL,
    professional_id UUID NOT NULL,
    appointment_id UUID,
    event_type TEXT NOT NULL CHECK (event_type IN ('confirmation', 'reminder', 'response', 'connection')),
    status TEXT NOT NULL CHECK (status IN ('sent', 'failed', 'scheduled', 'cancelled')),
    phone_number TEXT,
    message_content TEXT,
    message_id TEXT,
    error_message TEXT,
    event_data JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);

-- 3. Implementar Row Level Security (RLS)

-- Habilitar RLS nas tabelas
ALTER TABLE whatsapp_connection ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_logs ENABLE ROW LEVEL SECURITY;

-- Políticas para whatsapp_connection
CREATE POLICY "Users can view own whatsapp connections" ON whatsapp_connection
    FOR SELECT USING (
        professional_id IN (
            SELECT id FROM professionals WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert own whatsapp connections" ON whatsapp_connection
    FOR INSERT WITH CHECK (
        professional_id IN (
            SELECT id FROM professionals WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update own whatsapp connections" ON whatsapp_connection
    FOR UPDATE USING (
        professional_id IN (
            SELECT id FROM professionals WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Service role can manage all whatsapp connections" ON whatsapp_connection
    FOR ALL USING (auth.role() = 'service_role');

-- Políticas para whatsapp_configs
CREATE POLICY "Users can view own whatsapp configs" ON whatsapp_configs
    FOR SELECT USING (
        professional_id IN (
            SELECT id FROM professionals WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert own whatsapp configs" ON whatsapp_configs
    FOR INSERT WITH CHECK (
        professional_id IN (
            SELECT id FROM professionals WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update own whatsapp configs" ON whatsapp_configs
    FOR UPDATE USING (
        professional_id IN (
            SELECT id FROM professionals WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Service role can manage all whatsapp configs" ON whatsapp_configs
    FOR ALL USING (auth.role() = 'service_role');

-- Políticas para automation_logs
CREATE POLICY "Users can view own automation logs" ON automation_logs
    FOR SELECT USING (
        professional_id IN (
            SELECT id FROM professionals WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Service role can manage all automation logs" ON automation_logs
    FOR ALL USING (auth.role() = 'service_role');

-- 4. Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_whatsapp_connection_professional_id ON whatsapp_connection(professional_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_connection_instance_name ON whatsapp_connection(instance_name);
CREATE INDEX IF NOT EXISTS idx_whatsapp_connection_status ON whatsapp_connection(status);

CREATE INDEX IF NOT EXISTS idx_whatsapp_configs_professional_id ON whatsapp_configs(professional_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_configs_instance_id ON whatsapp_configs(instance_id);

CREATE INDEX IF NOT EXISTS idx_automation_logs_professional_id ON automation_logs(professional_id);
CREATE INDEX IF NOT EXISTS idx_automation_logs_appointment_id ON automation_logs(appointment_id);
CREATE INDEX IF NOT EXISTS idx_automation_logs_event_type ON automation_logs(event_type);
CREATE INDEX IF NOT EXISTS idx_automation_logs_status ON automation_logs(status);
CREATE INDEX IF NOT EXISTS idx_automation_logs_created_at ON automation_logs(created_at);

-- 5. Criar triggers para updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Aplicar trigger nas tabelas que têm updated_at
DROP TRIGGER IF EXISTS update_whatsapp_connection_updated_at ON whatsapp_connection;
CREATE TRIGGER update_whatsapp_connection_updated_at
    BEFORE UPDATE ON whatsapp_connection
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_whatsapp_configs_updated_at ON whatsapp_configs;
CREATE TRIGGER update_whatsapp_configs_updated_at
    BEFORE UPDATE ON whatsapp_configs
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 6. Criar função para limpeza de logs antigos
CREATE OR REPLACE FUNCTION cleanup_old_automation_logs()
RETURNS void AS $$
BEGIN
    DELETE FROM automation_logs 
    WHERE created_at < NOW() - INTERVAL '90 days';
END;
$$ LANGUAGE plpgsql;

-- 7. Criar função para validação de status de instância
CREATE OR REPLACE FUNCTION validate_whatsapp_instance_status()
RETURNS TRIGGER AS $$
BEGIN
    -- Validar se o status é válido
    IF NEW.status NOT IN ('disconnected', 'qr_ready', 'connected', 'error') THEN
        RAISE EXCEPTION 'Invalid status: %', NEW.status;
    END IF;
    
    -- Se status mudou para connected, atualizar last_connected_at
    IF NEW.status = 'connected' AND (OLD.status IS NULL OR OLD.status != 'connected') THEN
        NEW.last_connected_at = NOW();
    END IF;
    
    -- Se status mudou para disconnected, limpar qr_code
    IF NEW.status = 'disconnected' THEN
        NEW.qr_code = NULL;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Aplicar trigger de validação
DROP TRIGGER IF EXISTS validate_whatsapp_status ON whatsapp_connection;
CREATE TRIGGER validate_whatsapp_status
    BEFORE INSERT OR UPDATE ON whatsapp_connection
    FOR EACH ROW
    EXECUTE FUNCTION validate_whatsapp_instance_status();

-- 8. Criar view para dashboard de automação (opcional)
CREATE OR REPLACE VIEW automation_dashboard AS
SELECT 
    al.*,
    p.name as professional_name,
    a.client_name,
    a.client_phone,
    s.name as service_name,
    a.appointment_date,
    a.appointment_time,
    a.status as appointment_status
FROM automation_logs al
LEFT JOIN professionals p ON al.professional_id = p.id
LEFT JOIN appointments a ON al.appointment_id = a.id
LEFT JOIN services s ON a.service_id = s.id;

-- Aplicar RLS na view também
ALTER VIEW automation_dashboard OWNER TO postgres;
CREATE POLICY "Users can view own automation dashboard" ON automation_dashboard
    FOR SELECT USING (
        professional_id IN (
            SELECT id FROM professionals WHERE user_id = auth.uid()
        )
    );

-- Comentários para documentação
COMMENT ON TABLE whatsapp_connection IS 'Armazena conexões WhatsApp dos profissionais';
COMMENT ON TABLE whatsapp_configs IS 'Configurações de automação WhatsApp por profissional';
COMMENT ON TABLE automation_logs IS 'Logs de todas as ações de automação WhatsApp';
COMMENT ON FUNCTION cleanup_old_automation_logs() IS 'Limpa logs de automação com mais de 90 dias';
COMMENT ON FUNCTION validate_whatsapp_instance_status() IS 'Valida e atualiza status de instâncias WhatsApp';

-- Finalização
SELECT 'WhatsApp schema fix completed successfully!' as result;