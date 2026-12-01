-- ============================================================================
-- CORREÇÃO COMPLETA DO SCHEMA DA TABELA payment_settings
-- Execute este SQL no painel do Supabase (SQL Editor)
-- ============================================================================

-- 1. ATUALIZAR CONSTRAINT DO PROVIDER PARA INCLUIR PIX E PAGBANK
-- Remover constraint antiga
ALTER TABLE payment_settings DROP CONSTRAINT IF EXISTS payment_settings_provider_check;

-- Adicionar nova constraint com todos os providers
ALTER TABLE payment_settings 
ADD CONSTRAINT payment_settings_provider_check 
CHECK (provider IN ('mercadopago', 'pagseguro', 'stripe', 'pix', 'pagbank'));

-- 2. ADICIONAR COLUNAS DE CONFIGURAÇÃO DE JUROS (SE NÃO EXISTIREM)
ALTER TABLE payment_settings 
ADD COLUMN IF NOT EXISTS interest_rate DECIMAL(5,2) DEFAULT 0.00,
ADD COLUMN IF NOT EXISTS interest_free_installments INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS apply_interest_from_installment INTEGER DEFAULT 2;

-- 3. ADICIONAR CONSTRAINTS PARA VALIDAÇÃO DOS NOVOS CAMPOS
-- Remover constraints existentes se houver
ALTER TABLE payment_settings DROP CONSTRAINT IF EXISTS check_interest_rate;
ALTER TABLE payment_settings DROP CONSTRAINT IF EXISTS check_interest_free_installments;
ALTER TABLE payment_settings DROP CONSTRAINT IF EXISTS check_apply_interest_from_installment;

-- Adicionar novas constraints
ALTER TABLE payment_settings 
ADD CONSTRAINT check_interest_rate 
  CHECK (interest_rate >= 0 AND interest_rate <= 100);

ALTER TABLE payment_settings 
ADD CONSTRAINT check_interest_free_installments 
  CHECK (interest_free_installments >= 1);

ALTER TABLE payment_settings 
ADD CONSTRAINT check_apply_interest_from_installment 
  CHECK (apply_interest_from_installment >= 2);

-- 4. ATUALIZAR COMENTÁRIOS PARA DOCUMENTAÇÃO
COMMENT ON COLUMN payment_settings.provider IS 'Provedor de pagamento: mercadopago, pagseguro, stripe, pix ou pagbank';
COMMENT ON COLUMN payment_settings.interest_rate IS 'Taxa de juros mensal aplicada no parcelamento (em porcentagem)';
COMMENT ON COLUMN payment_settings.interest_free_installments IS 'Número de parcelas sem juros';
COMMENT ON COLUMN payment_settings.apply_interest_from_installment IS 'A partir de qual parcela aplicar juros (padrão: 2x)';

-- 5. ATUALIZAR REGISTROS EXISTENTES COM VALORES PADRÃO PARA JUROS
-- Para PagBank, definir configuração padrão de juros
UPDATE payment_settings 
SET 
  interest_rate = COALESCE(interest_rate, 2.99),
  interest_free_installments = COALESCE(interest_free_installments, 1),
  apply_interest_from_installment = COALESCE(apply_interest_from_installment, 2)
WHERE provider = 'pagbank';

-- Para outros provedores, manter sem juros por padrão
UPDATE payment_settings 
SET 
  interest_rate = COALESCE(interest_rate, 0.00),
  interest_free_installments = COALESCE(interest_free_installments, 12),
  apply_interest_from_installment = COALESCE(apply_interest_from_installment, 13)
WHERE provider IN ('mercadopago', 'pagseguro', 'stripe', 'pix');

-- 6. VERIFICAR SE TODAS AS COLUNAS NECESSÁRIAS EXISTEM
SELECT 
  column_name, 
  data_type, 
  is_nullable, 
  column_default
FROM information_schema.columns 
WHERE table_name = 'payment_settings' 
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- 7. VERIFICAR CONSTRAINTS ATUAIS
SELECT 
  conname as constraint_name,
  contype as constraint_type,
  pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint 
WHERE conrelid = 'payment_settings'::regclass
ORDER BY conname;

-- Schema da tabela payment_settings atualizado com sucesso!
-- Providers suportados: mercadopago, pagseguro, stripe, pix, pagbank
-- Colunas de juros adicionadas: interest_rate, interest_free_installments, apply_interest_from_installment