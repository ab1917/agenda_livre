-- ============================================================================
-- ADICIONAR CAMPOS DE CONFIGURAÇÃO DE JUROS
-- Execute este SQL no painel do Supabase (SQL Editor)
-- ============================================================================

-- Adicionar campos para configuração de juros na tabela payment_settings
ALTER TABLE payment_settings 
ADD COLUMN IF NOT EXISTS interest_rate DECIMAL(5,2) DEFAULT 0.00,
ADD COLUMN IF NOT EXISTS interest_free_installments INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS apply_interest_from_installment INTEGER DEFAULT 2;

-- Comentários para documentação dos novos campos
COMMENT ON COLUMN payment_settings.interest_rate IS 'Taxa de juros mensal aplicada no parcelamento (em porcentagem)';
COMMENT ON COLUMN payment_settings.interest_free_installments IS 'Número de parcelas sem juros';
COMMENT ON COLUMN payment_settings.apply_interest_from_installment IS 'A partir de qual parcela aplicar juros (padrão: 2x)';

-- Adicionar constraints para validação
ALTER TABLE payment_settings 
ADD CONSTRAINT check_interest_rate CHECK (interest_rate >= 0 AND interest_rate <= 100),
ADD CONSTRAINT check_interest_free_installments CHECK (interest_free_installments >= 1),
ADD CONSTRAINT check_apply_interest_from_installment CHECK (apply_interest_from_installment >= 2);

-- Atualizar registros existentes com valores padrão
UPDATE payment_settings 
SET 
  interest_rate = 2.99,  -- Taxa padrão do PagBank
  interest_free_installments = 1,
  apply_interest_from_installment = 2
WHERE provider = 'pagbank' AND interest_rate IS NULL;

-- Para outros provedores, manter sem juros por padrão
UPDATE payment_settings 
SET 
  interest_rate = 0.00,
  interest_free_installments = 12,
  apply_interest_from_installment = 13
WHERE provider != 'pagbank' AND interest_rate IS NULL;