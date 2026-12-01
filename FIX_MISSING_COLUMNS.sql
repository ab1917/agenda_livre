-- ============================================================================
-- SCRIPT PARA ADICIONAR COLUNAS FALTANTES NA TABELA payment_settings
-- Execute este SQL no painel do Supabase (SQL Editor)
-- ============================================================================

-- Adicionar a coluna accepts_pix se ela não existir
ALTER TABLE payment_settings 
ADD COLUMN IF NOT EXISTS accepts_pix BOOLEAN DEFAULT true;

-- Adicionar a coluna accepts_boleto se ela não existir
ALTER TABLE payment_settings 
ADD COLUMN IF NOT EXISTS accepts_boleto BOOLEAN DEFAULT false;

-- Adicionar comentários para documentação
COMMENT ON COLUMN payment_settings.accepts_pix IS 'Se aceita pagamento via PIX';
COMMENT ON COLUMN payment_settings.accepts_boleto IS 'Se aceita pagamento via boleto';

-- Verificar se as colunas foram adicionadas corretamente
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'payment_settings' 
AND column_name IN ('accepts_pix', 'accepts_boleto')
ORDER BY column_name;

-- Verificar estrutura completa da tabela
SELECT column_name, data_type, column_default 
FROM information_schema.columns 
WHERE table_name = 'payment_settings' 
ORDER BY ordinal_position;

-- Colunas accepts_pix e accepts_boleto adicionadas com sucesso!
-- O erro "Could not find the 'accepts_pix' column" deve ser resolvido.