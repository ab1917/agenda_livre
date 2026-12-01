-- ============================================================================
-- SCRIPT PARA ADICIONAR COLUNA accepts_pix NA TABELA payment_settings
-- Execute este SQL no painel do Supabase (SQL Editor)
-- ============================================================================

-- Adicionar a coluna accepts_pix se ela não existir
ALTER TABLE payment_settings 
ADD COLUMN IF NOT EXISTS accepts_pix BOOLEAN DEFAULT true;

-- Adicionar comentário para documentação
COMMENT ON COLUMN payment_settings.accepts_pix IS 'Se aceita pagamento via PIX';

-- Verificar se a coluna foi adicionada corretamente
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'payment_settings' 
AND column_name = 'accepts_pix';

-- Verificar estrutura completa da tabela
SELECT column_name, data_type, column_default 
FROM information_schema.columns 
WHERE table_name = 'payment_settings' 
ORDER BY ordinal_position;