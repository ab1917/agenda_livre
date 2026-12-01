-- ============================================================================
-- ADICIONAR COLUNA WEBHOOK_SECRET À TABELA PAYMENT_SETTINGS
-- Execute este SQL no painel do Supabase (SQL Editor)
-- ============================================================================

-- Adicionar a coluna webhook_secret se ela não existir
ALTER TABLE payment_settings 
ADD COLUMN IF NOT EXISTS webhook_secret TEXT;

-- Adicionar comentário para documentação
COMMENT ON COLUMN payment_settings.webhook_secret IS 'Segredo para validar webhooks';

-- Verificar se a coluna foi adicionada
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'payment_settings' 
AND column_name = 'webhook_secret';