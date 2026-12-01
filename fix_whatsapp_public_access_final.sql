-- =====================================================
-- FIX WHATSAPP PUBLIC ACCESS - FINAL VERSION
-- =====================================================
-- Este script resolve o problema de acesso público às tabelas WhatsApp
-- criando views públicas seguras e tratando todos os possíveis erros
-- =====================================================

-- 1. PRIMEIRO, ADICIONAR COLUNAS FALTANTES SE NECESSÁRIO
DO $$
BEGIN
    -- Adicionar colunas na tabela whatsapp_connection
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'whatsapp_connection' AND column_name = 'professional_name') THEN
        ALTER TABLE whatsapp_connection ADD COLUMN professional_name TEXT;
        RAISE NOTICE 'Coluna professional_name adicionada à whatsapp_connection';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'whatsapp_connection' AND column_name = 'phone_connected') THEN
        ALTER TABLE whatsapp_connection ADD COLUMN phone_connected BOOLEAN DEFAULT false;
        RAISE NOTICE 'Coluna phone_connected adicionada à whatsapp_connection';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'whatsapp_connection' AND column_name = 'profile_name') THEN
        ALTER TABLE whatsapp_connection ADD COLUMN profile_name TEXT;
        RAISE NOTICE 'Coluna profile_name adicionada à whatsapp_connection';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'whatsapp_connection' AND column_name = 'profile_picture_url') THEN
        ALTER TABLE whatsapp_connection ADD COLUMN profile_picture_url TEXT;
        RAISE NOTICE 'Coluna profile_picture_url adicionada à whatsapp_connection';
    END IF;
    
    -- Adicionar colunas na tabela whatsapp_configs
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'whatsapp_configs' AND column_name = 'webhook_url') THEN
        ALTER TABLE whatsapp_configs ADD COLUMN webhook_url TEXT;
        RAISE NOTICE 'Coluna webhook_url adicionada à whatsapp_configs';
    END IF;
END $$;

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
DO $$
DECLARE
    config_count INTEGER;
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
    );
    
    GET DIAGNOSTICS config_count = ROW_COUNT;
    RAISE NOTICE 'Configurações padrão criadas: % registros', config_count;
    
EXCEPTION
    WHEN others THEN
        RAISE NOTICE 'Erro ao criar configurações padrão: %', SQLERRM;
        RAISE NOTICE 'Continuando com o script...';
END $$;

-- 5. ATUALIZAR DADOS EXISTENTES
DO $$
BEGIN
    -- Atualizar phone_connected baseado no status
    UPDATE whatsapp_connection 
    SET phone_connected = (status = 'connected')
    WHERE phone_connected IS NULL OR phone_connected != (status = 'connected');
    
    RAISE NOTICE 'Campo phone_connected atualizado';
    
    -- Atualizar professional_name se estiver vazio
    UPDATE whatsapp_connection wc
    SET professional_name = p.name
    FROM professionals p
    WHERE wc.professional_id = p.id 
    AND (wc.professional_name IS NULL OR wc.professional_name = '');
    
    RAISE NOTICE 'Campo professional_name atualizado';
    
EXCEPTION
    WHEN others THEN
        RAISE NOTICE 'Erro ao atualizar dados existentes: %', SQLERRM;
END $$;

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
DO $$
DECLARE
    connection_count INTEGER;
    config_count INTEGER;
    view_count INTEGER;
BEGIN
    -- Contar conexões ativas
    SELECT COUNT(*) INTO connection_count FROM public_whatsapp_connections;
    
    -- Contar configurações ativas
    SELECT COUNT(*) INTO config_count FROM public_whatsapp_configs;
    
    -- Verificar se as views foram criadas
    SELECT COUNT(*) INTO view_count 
    FROM information_schema.views 
    WHERE table_name IN ('public_whatsapp_connections', 'public_whatsapp_configs');
    
    RAISE NOTICE '=== VERIFICAÇÃO FINAL ===';
    RAISE NOTICE 'Views criadas: %', view_count;
    RAISE NOTICE 'Conexões WhatsApp ativas: %', connection_count;
    RAISE NOTICE 'Configurações WhatsApp ativas: %', config_count;
    
    IF view_count = 2 THEN
        RAISE NOTICE '✅ Views públicas criadas com sucesso!';
    ELSE
        RAISE NOTICE '❌ Problema na criação das views';
    END IF;
    
END $$;

-- Query para verificar profissionais e status WhatsApp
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

-- Log de sucesso final
DO $$ 
BEGIN 
    RAISE NOTICE '=== SCRIPT CONCLUÍDO ===';
    RAISE NOTICE '✅ Views públicas para WhatsApp configuradas';
    RAISE NOTICE '🔧 Função public_check_whatsapp_status() disponível';
    RAISE NOTICE '📋 Execute a query de verificação acima para confirmar o status';
    RAISE NOTICE '🚀 A página pública agora pode acessar dados do WhatsApp';
END $$;