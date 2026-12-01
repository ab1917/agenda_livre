-- =====================================================
-- FIX WHATSAPP INTEGRATION - COMPLETE SOLUTION
-- =====================================================
-- Este script resolve todos os problemas da integração WhatsApp:
-- 1. Cria configurações padrão para profissionais com conexão ativa
-- 2. Permite acesso público para verificação de status
-- 3. Verifica e corrige a estrutura das tabelas
-- =====================================================

-- 1. CRIAR CONFIGURAÇÕES PADRÃO PARA PROFISSIONAIS COM CONEXÃO ATIVA
INSERT INTO whatsapp_configs (
    professional_id,
    instance_id,
    is_active,
    confirmation_enabled,
    reminder_enabled,
    confirmation_delay_minutes,
    reminder_delay_hours,
    confirmation_template,
    reminder_template,
    created_at,
    updated_at
)
SELECT 
    wc.professional_id,
    wc.instance_name,
    true as is_active,
    true as confirmation_enabled,
    true as reminder_enabled,
    5 as confirmation_delay_minutes,
    24 as reminder_delay_hours,
    'Olá {clientName}! 👋

Confirmamos seu agendamento:
📅 Data: {date}
⏰ Horário: {time}
💼 Serviço: {serviceName}
👨‍⚕️ Profissional: {professionalName}
📍 Endereço: {professionalAddress}

Responda SIM para confirmar ou NÃO para cancelar.' as confirmation_template,
    'Oi {clientName}! ⏰

Lembramos que você tem um agendamento:
📅 {date} às {time}
💼 {serviceName}

Confirme sua presença respondendo SIM.
Para cancelar, responda NÃO.' as reminder_template,
    NOW() as created_at,
    NOW() as updated_at
FROM whatsapp_connection wc
WHERE wc.status = 'connected'
AND NOT EXISTS (
    SELECT 1 FROM whatsapp_configs wconf 
    WHERE wconf.professional_id = wc.professional_id
)
ON CONFLICT (professional_id) DO UPDATE SET
    is_active = EXCLUDED.is_active,
    confirmation_enabled = EXCLUDED.confirmation_enabled,
    updated_at = EXCLUDED.updated_at;
-- 2. PERMITIR ACESSO PÚBLICO PARA VERIFICAÇÃO DE STATUS
-- Política para permitir acesso público de leitura às conexões WhatsApp
DROP POLICY IF EXISTS "Public can check whatsapp connection status" ON whatsapp_connection;
CREATE POLICY "Public can check whatsapp connection status" ON whatsapp_connection
    FOR SELECT USING (true);

-- Política para permitir acesso público de leitura às configurações WhatsApp
DROP POLICY IF EXISTS "Public can check whatsapp config status" ON whatsapp_configs;
CREATE POLICY "Public can check whatsapp config status" ON whatsapp_configs
    FOR SELECT USING (true);

-- 3. VERIFICAR E CORRIGIR ESTRUTURA DAS TABELAS
-- Adicionar colunas que podem estar faltando na tabela whatsapp_configs
ALTER TABLE whatsapp_configs ADD COLUMN IF NOT EXISTS webhook_url TEXT;

-- Adicionar colunas que podem estar faltando na tabela whatsapp_connection
ALTER TABLE whatsapp_connection ADD COLUMN IF NOT EXISTS professional_name TEXT;
ALTER TABLE whatsapp_connection ADD COLUMN IF NOT EXISTS phone_connected BOOLEAN DEFAULT false;
ALTER TABLE whatsapp_connection ADD COLUMN IF NOT EXISTS profile_name TEXT;
ALTER TABLE whatsapp_connection ADD COLUMN IF NOT EXISTS profile_picture_url TEXT;

-- 4. ATUALIZAR DADOS EXISTENTES
-- Atualizar phone_connected baseado no status
UPDATE whatsapp_connection 
SET phone_connected = (status = 'connected')
WHERE phone_connected IS NULL OR phone_connected != (status = 'connected');

-- Atualizar professional_name se estiver vazio
UPDATE whatsapp_connection wc
SET professional_name = p.name
FROM professionals p
WHERE wc.professional_id = p.id 
AND (wc.professional_name IS NULL OR wc.professional_name = '');

-- 5. VERIFICAÇÃO FINAL
-- Verificar se as configurações foram criadas corretamente
SELECT 
    wc.professional_name,
    wc.instance_name,
    wc.status as connection_status,
    wc.phone_number,
    wconf.is_active,
    wconf.confirmation_enabled,
    wconf.reminder_enabled,
    CASE 
        WHEN wc.status = 'connected' AND wconf.is_active AND wconf.confirmation_enabled 
        THEN '✅ FUNCIONANDO'
        WHEN wc.status = 'connected' AND (wconf.is_active IS NULL OR NOT wconf.confirmation_enabled)
        THEN '⚠️ CONECTADO MAS SEM CONFIG'
        WHEN wc.status != 'connected'
        THEN '❌ DESCONECTADO'
        ELSE '❓ VERIFICAR'
    END as integration_status
FROM whatsapp_connection wc
LEFT JOIN whatsapp_configs wconf ON wc.professional_id = wconf.professional_id
ORDER BY wc.professional_name;

-- Comentários explicativos
COMMENT ON POLICY "Public can check whatsapp connection status" ON whatsapp_connection IS 
'Permite que a página pública de agendamento verifique se o profissional tem WhatsApp conectado';

COMMENT ON POLICY "Public can check whatsapp config status" ON whatsapp_configs IS 
'Permite que a página pública de agendamento verifique se o profissional tem confirmações WhatsApp habilitadas';

-- Log de sucesso
DO $$ 
BEGIN 
    RAISE NOTICE '✅ Integração WhatsApp corrigida com sucesso!';
    RAISE NOTICE '📋 Execute a query de verificação acima para confirmar o status';
END $$;