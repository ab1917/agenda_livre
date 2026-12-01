-- =====================================================
-- FIX WHATSAPP PUBLIC ACCESS - CORRECTED VERSION
-- =====================================================
-- Este script resolve o problema de acesso público às tabelas WhatsApp
-- criando views públicas seguras, similar ao padrão já usado no sistema
-- =====================================================

-- 1. PRIMEIRO, ADICIONAR COLUNAS FALTANTES SE NECESSÁRIO
ALTER TABLE whatsapp_connection ADD COLUMN IF NOT EXISTS professional_name TEXT;
ALTER TABLE whatsapp_connection ADD COLUMN IF NOT EXISTS phone_connected BOOLEAN DEFAULT false;
ALTER TABLE whatsapp_connection ADD COLUMN IF NOT EXISTS profile_name TEXT;
ALTER TABLE whatsapp_connection ADD COLUMN IF NOT EXISTS profile_picture_url TEXT;
ALTER TABLE whatsapp_configs ADD COLUMN IF NOT EXISTS webhook_url TEXT;

-- 2. CRIAR VIEWS PÚBLICAS PARA WHATSAPP (seguindo padrão do sistema)

-- View pública para conexões WhatsApp (apenas dados necessários)
DROP VIEW IF EXISTS public_whatsapp_connections;
CREATE VIEW public_whatsapp_connections AS
SELECT 
  professional_id,
  status,
  phone_number,
  instance_name,
  COALESCE(phone_connected, false) as phone_connected,
  profile_name,
  last_connected_at
FROM whatsapp_connection
WHERE status = 'connected'; -- Apenas conexões ativas

-- View pública para configurações WhatsApp (apenas dados necessários)
DROP VIEW IF EXISTS public_whatsapp_configs;
CREATE VIEW public_whatsapp_configs AS
SELECT 
  professional_id,
  instance_id,
  is_active,
  confirmation_enabled,
  reminder_enabled,
  confirmation_delay_minutes,
  reminder_delay_hours
FROM whatsapp_configs
WHERE is_active = true; -- Apenas configurações ativas

-- 3. GARANTIR ACESSO PÚBLICO ÀS VIEWS
GRANT SELECT ON public_whatsapp_connections TO anon;
GRANT SELECT ON public_whatsapp_configs TO anon;

-- 4. CRIAR CONFIGURAÇÕES PADRÃO PARA PROFISSIONAIS COM CONEXÃO ATIVA
-- Primeiro, vamos verificar se existe uma constraint única na tabela
DO $$
BEGIN
    -- Tentar criar configurações padrão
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
    );
    
    RAISE NOTICE 'Configurações padrão criadas para profissionais com WhatsApp ativo';
EXCEPTION
    WHEN others THEN
        RAISE NOTICE 'Erro ao criar configurações padrão: %', SQLERRM;
END $$;

-- 5. ATUALIZAR DADOS EXISTENTES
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

-- 6. CRIAR FUNÇÃO HELPER PARA VERIFICAÇÃO PÚBLICA DE WHATSAPP
CREATE OR REPLACE FUNCTION public_check_whatsapp_status(prof_id UUID)
RETURNS TABLE (
  has_whatsapp BOOLEAN,
  is_active BOOLEAN,
  confirmation_enabled BOOLEAN,
  phone_number TEXT,
  instance_name TEXT
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    CASE WHEN wc.professional_id IS NOT NULL THEN true ELSE false END as has_whatsapp,
    COALESCE(wconf.is_active, false) as is_active,
    COALESCE(wconf.confirmation_enabled, false) as confirmation_enabled,
    wc.phone_number,
    wc.instance_name
  FROM whatsapp_connection wc
  LEFT JOIN whatsapp_configs wconf ON wc.professional_id = wconf.professional_id
  WHERE wc.professional_id = prof_id 
  AND wc.status = 'connected'
  LIMIT 1;
  
  -- Se não encontrou nenhum resultado, retornar valores padrão
  IF NOT FOUND THEN
    RETURN QUERY SELECT false, false, false, NULL::TEXT, NULL::TEXT;
  END IF;
END;
$$;

-- Permitir acesso público à função
GRANT EXECUTE ON FUNCTION public_check_whatsapp_status(UUID) TO anon;

-- 7. VERIFICAÇÃO FINAL
-- Query para verificar se tudo está funcionando
SELECT 
    p.name as professional_name,
    p.slug,
    CASE 
        WHEN pwc.professional_id IS NOT NULL THEN '✅ CONECTADO'
        ELSE '❌ SEM WHATSAPP'
    END as connection_status,
    CASE 
        WHEN pwconf.professional_id IS NOT NULL THEN '✅ CONFIGURADO'
        ELSE '❌ SEM CONFIG'
    END as config_status,
    pwc.phone_number,
    pwconf.confirmation_enabled,
    pwconf.reminder_enabled
FROM professionals p
LEFT JOIN public_whatsapp_connections pwc ON p.id = pwc.professional_id
LEFT JOIN public_whatsapp_configs pwconf ON p.id = pwconf.professional_id
ORDER BY p.name;

-- Comentários explicativos
COMMENT ON VIEW public_whatsapp_connections IS 
'View pública que expõe apenas dados necessários das conexões WhatsApp ativas para verificação na página pública';

COMMENT ON VIEW public_whatsapp_configs IS 
'View pública que expõe apenas dados necessários das configurações WhatsApp ativas para verificação na página pública';

COMMENT ON FUNCTION public_check_whatsapp_status(UUID) IS 
'Função pública para verificar status completo do WhatsApp de um profissional de forma segura';

-- Log de sucesso
DO $$ 
BEGIN 
    RAISE NOTICE '✅ Views públicas para WhatsApp criadas com sucesso!';
    RAISE NOTICE '🔍 Execute a query de verificação acima para confirmar o status';
    RAISE NOTICE '📋 As views public_whatsapp_connections e public_whatsapp_configs estão disponíveis';
    RAISE NOTICE '🔧 A função public_check_whatsapp_status() está disponível para uso público';
END $$;