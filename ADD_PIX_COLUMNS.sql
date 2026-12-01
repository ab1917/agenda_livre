-- ============================================================================
-- ADICIONAR COLUNAS ESPECÍFICAS PARA PIX NA TABELA payment_settings
-- Execute este SQL no painel do Supabase (SQL Editor)
-- ============================================================================

-- Adicionar colunas específicas para PIX
ALTER TABLE payment_settings 
ADD COLUMN IF NOT EXISTS pix_key TEXT,
ADD COLUMN IF NOT EXISTS pix_key_type TEXT CHECK (pix_key_type IN ('cpf', 'cnpj', 'email', 'phone', 'random'));

-- Comentários para documentação
COMMENT ON COLUMN payment_settings.pix_key IS 'Chave PIX do profissional (CPF, CNPJ, email, telefone ou chave aleatória)';
COMMENT ON COLUMN payment_settings.pix_key_type IS 'Tipo da chave PIX: cpf, cnpj, email, phone ou random';

-- Migrar dados existentes do provider PIX
-- Mover dados do access_token para pix_key e public_key para pix_key_type
UPDATE payment_settings 
SET 
  pix_key = access_token,
  pix_key_type = COALESCE(public_key, 'email')
WHERE provider = 'pix' AND pix_key IS NULL;

-- Para registros PIX, limpar access_token e public_key já que agora temos campos específicos
-- Mas manter access_token para compatibilidade com código existente
-- UPDATE payment_settings 
-- SET public_key = NULL
-- WHERE provider = 'pix';

-- Verificar a migração
SELECT 
  id,
  provider,
  access_token,
  public_key,
  pix_key,
  pix_key_type,
  is_active
FROM payment_settings 
WHERE provider = 'pix'
ORDER BY created_at DESC;

-- Colunas PIX adicionadas com sucesso!
-- Dados migrados: access_token -> pix_key, public_key -> pix_key_type