-- ============================================================================
-- ADICIONAR COLUNAS OAUTH DO MERCADO PAGO NA TABELA payment_settings
-- Execute este SQL no painel do Supabase (SQL Editor)
-- ============================================================================

ALTER TABLE payment_settings
  ADD COLUMN IF NOT EXISTS mp_user_id TEXT,
  ADD COLUMN IF NOT EXISTS mp_connected BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS mp_token_expires_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS mp_refresh_token TEXT,
  ADD COLUMN IF NOT EXISTS mp_scope TEXT;

COMMENT ON COLUMN payment_settings.mp_user_id IS 'ID do usuário no Mercado Pago (obtido via OAuth)';
COMMENT ON COLUMN payment_settings.mp_connected IS 'Indica se a conta foi conectada via OAuth';
COMMENT ON COLUMN payment_settings.mp_token_expires_at IS 'Data de expiração do access_token OAuth';
COMMENT ON COLUMN payment_settings.mp_refresh_token IS 'Refresh token para renovar o access_token';
COMMENT ON COLUMN payment_settings.mp_scope IS 'Escopos autorizados pelo usuário';
