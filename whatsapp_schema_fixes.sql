-- Adicionar coluna webhook_url
ALTER TABLE whatsapp_configs ADD COLUMN IF NOT EXISTS webhook_url TEXT;

-- Habilitar Row Level Security
ALTER TABLE whatsapp_connection ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_logs ENABLE ROW LEVEL SECURITY;

-- Criar políticas RLS para whatsapp_connection
DROP POLICY IF EXISTS "Users can view own whatsapp connections" ON whatsapp_connection;
CREATE POLICY "Users can view own whatsapp connections" ON whatsapp_connection
    FOR SELECT USING (
        professional_id IN (
            SELECT id FROM professionals WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can insert own whatsapp connections" ON whatsapp_connection;
CREATE POLICY "Users can insert own whatsapp connections" ON whatsapp_connection
    FOR INSERT WITH CHECK (
        professional_id IN (
            SELECT id FROM professionals WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can update own whatsapp connections" ON whatsapp_connection;
CREATE POLICY "Users can update own whatsapp connections" ON whatsapp_connection
    FOR UPDATE USING (
        professional_id IN (
            SELECT id FROM professionals WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Service role can manage all whatsapp connections" ON whatsapp_connection;
CREATE POLICY "Service role can manage all whatsapp connections" ON whatsapp_connection
    FOR ALL USING (auth.role() = 'service_role');

-- Criar políticas RLS para whatsapp_configs
DROP POLICY IF EXISTS "Users can view own whatsapp configs" ON whatsapp_configs;
CREATE POLICY "Users can view own whatsapp configs" ON whatsapp_configs
    FOR SELECT USING (
        professional_id IN (
            SELECT id FROM professionals WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can insert own whatsapp configs" ON whatsapp_configs;
CREATE POLICY "Users can insert own whatsapp configs" ON whatsapp_configs
    FOR INSERT WITH CHECK (
        professional_id IN (
            SELECT id FROM professionals WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can update own whatsapp configs" ON whatsapp_configs;
CREATE POLICY "Users can update own whatsapp configs" ON whatsapp_configs
    FOR UPDATE USING (
        professional_id IN (
            SELECT id FROM professionals WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Service role can manage all whatsapp configs" ON whatsapp_configs;
CREATE POLICY "Service role can manage all whatsapp configs" ON whatsapp_configs
    FOR ALL USING (auth.role() = 'service_role');

-- Criar políticas RLS para automation_logs
DROP POLICY IF EXISTS "Users can view own automation logs" ON automation_logs;
CREATE POLICY "Users can view own automation logs" ON automation_logs
    FOR SELECT USING (
        professional_id IN (
            SELECT id FROM professionals WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Service role can manage all automation logs" ON automation_logs;
CREATE POLICY "Service role can manage all automation logs" ON automation_logs
    FOR ALL USING (auth.role() = 'service_role');

-- Criar índices de performance
CREATE INDEX IF NOT EXISTS idx_whatsapp_connection_professional_id ON whatsapp_connection(professional_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_connection_instance_name ON whatsapp_connection(instance_name);
CREATE INDEX IF NOT EXISTS idx_whatsapp_connection_status ON whatsapp_connection(status);
CREATE INDEX IF NOT EXISTS idx_whatsapp_configs_professional_id ON whatsapp_configs(professional_id);
CREATE INDEX IF NOT EXISTS idx_automation_logs_professional_id ON automation_logs(professional_id);
CREATE INDEX IF NOT EXISTS idx_automation_logs_created_at ON automation_logs(created_at);

-- Criar função e triggers para updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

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