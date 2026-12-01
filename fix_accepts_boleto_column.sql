-- ============================================================================
-- SCRIPT PARA ADICIONAR COLUNA accepts_boleto NA TABELA payment_settings
-- Execute este SQL no painel do Supabase (SQL Editor)
-- ============================================================================

-- Adicionar a coluna accepts_boleto se ela não existir
ALTER TABLE payment_settings 
ADD COLUMN IF NOT EXISTS accepts_boleto BOOLEAN DEFAULT false;

-- Adicionar comentário para documentação
COMMENT ON COLUMN payment_settings.accepts_boleto IS 'Se aceita pagamento via boleto';

-- Verificar se a coluna foi adicionada corretamente
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'payment_settings' 
AND column_name = 'accepts_boleto';

-- Mostrar estrutura atual da tabela
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'payment_settings' 
ORDER BY ordinal_position;