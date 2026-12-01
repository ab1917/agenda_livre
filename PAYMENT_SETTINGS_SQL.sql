-- ============================================================================
-- TABELA DE CONFIGURAÇÕES DE PAGAMENTO
-- Execute este SQL no painel do Supabase (SQL Editor)
-- ============================================================================

-- Criar tabela payment_settings se não existir
CREATE TABLE IF NOT EXISTS payment_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  professional_id UUID NOT NULL REFERENCES professionals(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('mercadopago', 'pagseguro', 'stripe')),
  access_token TEXT NOT NULL,
  public_key TEXT,
  webhook_url TEXT,
  webhook_secret TEXT,
  is_active BOOLEAN DEFAULT true,
  max_installments INTEGER DEFAULT 12 CHECK (max_installments > 0),
  accepts_credit_card BOOLEAN DEFAULT true,
  accepts_pix BOOLEAN DEFAULT true,
  accepts_boleto BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Garantir que cada profissional tenha apenas uma configuração ativa por provedor
  UNIQUE(professional_id, provider)
);

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_payment_settings_professional_id ON payment_settings(professional_id);
CREATE INDEX IF NOT EXISTS idx_payment_settings_provider ON payment_settings(provider);
CREATE INDEX IF NOT EXISTS idx_payment_settings_active ON payment_settings(is_active) WHERE is_active = true;

-- Habilitar RLS (Row Level Security)
ALTER TABLE payment_settings ENABLE ROW LEVEL SECURITY;

-- Política para permitir que profissionais vejam apenas suas próprias configurações
CREATE POLICY "Profissionais podem ver suas configurações" ON payment_settings
  FOR SELECT
  USING (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  );

-- Política para permitir que profissionais insiram suas próprias configurações
CREATE POLICY "Profissionais podem inserir suas configurações" ON payment_settings
  FOR INSERT
  WITH CHECK (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  );

-- Política para permitir que profissionais atualizem suas próprias configurações
CREATE POLICY "Profissionais podem atualizar suas configurações" ON payment_settings
  FOR UPDATE
  USING (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  );

-- Política para permitir que profissionais deletem suas próprias configurações
CREATE POLICY "Profissionais podem deletar suas configurações" ON payment_settings
  FOR DELETE
  USING (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  );

-- Política para permitir acesso público de leitura (necessário para Edge Functions)
CREATE POLICY "Acesso público para Edge Functions" ON payment_settings
  FOR SELECT
  USING (true);

-- Função para atualizar o campo updated_at automaticamente
CREATE OR REPLACE FUNCTION update_payment_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para atualizar updated_at automaticamente
DROP TRIGGER IF EXISTS trigger_update_payment_settings_updated_at ON payment_settings;
CREATE TRIGGER trigger_update_payment_settings_updated_at
  BEFORE UPDATE ON payment_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_payment_settings_updated_at();

-- Comentários para documentação
COMMENT ON TABLE payment_settings IS 'Configurações de pagamento para cada profissional';
COMMENT ON COLUMN payment_settings.professional_id IS 'ID do profissional que possui esta configuração';
COMMENT ON COLUMN payment_settings.provider IS 'Provedor de pagamento: mercadopago, pagseguro ou stripe';
COMMENT ON COLUMN payment_settings.access_token IS 'Token de acesso para a API do provedor';
COMMENT ON COLUMN payment_settings.public_key IS 'Chave pública do provedor (quando aplicável)';
COMMENT ON COLUMN payment_settings.webhook_url IS 'URL do webhook para receber notificações';
COMMENT ON COLUMN payment_settings.webhook_secret IS 'Segredo para validar webhooks';
COMMENT ON COLUMN payment_settings.is_active IS 'Se esta configuração está ativa';
COMMENT ON COLUMN payment_settings.max_installments IS 'Número máximo de parcelas permitidas';
COMMENT ON COLUMN payment_settings.accepts_credit_card IS 'Se aceita pagamento com cartão de crédito';
COMMENT ON COLUMN payment_settings.accepts_pix IS 'Se aceita pagamento via PIX';
COMMENT ON COLUMN payment_settings.accepts_boleto IS 'Se aceita pagamento via boleto';

-- Exemplo de inserção (remova os comentários para usar)
/*
INSERT INTO payment_settings (
  professional_id,
  provider,
  access_token,
  public_key,
  webhook_url,
  is_active,
  max_installments,
  accepts_credit_card,
  accepts_pix
) VALUES (
  'uuid-do-profissional',
  'mercadopago',
  'APP_USR-seu-access-token',
  'APP_USR-sua-public-key',
  'https://seu-projeto.supabase.co/functions/v1/mercadopago-webhook?professional_id=uuid-do-profissional',
  true,
  12,
  true,
  true
);
*/