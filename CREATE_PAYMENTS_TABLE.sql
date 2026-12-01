-- ============================================================================
-- TABELA DE PAGAMENTOS
-- Execute este SQL no painel do Supabase (SQL Editor)
-- ============================================================================

-- Criar tabela payments se não existir
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  professional_id UUID NOT NULL REFERENCES professionals(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  amount DECIMAL(10,2) NOT NULL,
  description TEXT,
  client_name TEXT NOT NULL,
  client_email TEXT,
  client_phone TEXT,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('credit_card', 'pix', 'boleto')),
  installments INTEGER DEFAULT 1 CHECK (installments > 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'approved', 'rejected', 'cancelled', 'refunded')),
  provider TEXT NOT NULL CHECK (provider IN ('mercadopago', 'pagseguro', 'stripe')),
  provider_payment_id TEXT,
  provider_payment_url TEXT,
  qr_code TEXT,
  qr_code_base64 TEXT,
  boleto_url TEXT,
  expires_at TIMESTAMP WITH TIME ZONE,
  paid_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Índices para melhor performance
  UNIQUE(provider_payment_id, provider)
);

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_payments_professional_id ON payments(professional_id);
CREATE INDEX IF NOT EXISTS idx_payments_booking_id ON payments(booking_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_provider ON payments(provider);
CREATE INDEX IF NOT EXISTS idx_payments_provider_payment_id ON payments(provider_payment_id);
CREATE INDEX IF NOT EXISTS idx_payments_created_at ON payments(created_at);

-- Habilitar RLS (Row Level Security)
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- Política para permitir que profissionais vejam apenas seus próprios pagamentos
CREATE POLICY "Profissionais podem ver seus pagamentos" ON payments
  FOR SELECT
  USING (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  );

-- Política para permitir que profissionais insiram seus próprios pagamentos
CREATE POLICY "Profissionais podem inserir seus pagamentos" ON payments
  FOR INSERT
  WITH CHECK (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  );

-- Política para permitir que profissionais atualizem seus próprios pagamentos
CREATE POLICY "Profissionais podem atualizar seus pagamentos" ON payments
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

-- Política para permitir acesso público de leitura (necessário para Edge Functions)
CREATE POLICY "Acesso público para Edge Functions" ON payments
  FOR SELECT
  USING (true);

-- Política para permitir que Edge Functions insiram/atualizem pagamentos
CREATE POLICY "Edge Functions podem gerenciar pagamentos" ON payments
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Função para atualizar o campo updated_at automaticamente
CREATE OR REPLACE FUNCTION update_payments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para atualizar updated_at automaticamente
DROP TRIGGER IF EXISTS trigger_update_payments_updated_at ON payments;
CREATE TRIGGER trigger_update_payments_updated_at
  BEFORE UPDATE ON payments
  FOR EACH ROW
  EXECUTE FUNCTION update_payments_updated_at();

-- Comentários para documentação
COMMENT ON TABLE payments IS 'Tabela de pagamentos processados pelo sistema';
COMMENT ON COLUMN payments.professional_id IS 'ID do profissional que recebe o pagamento';
COMMENT ON COLUMN payments.booking_id IS 'ID do agendamento relacionado (opcional)';
COMMENT ON COLUMN payments.amount IS 'Valor do pagamento em reais';
COMMENT ON COLUMN payments.description IS 'Descrição do pagamento';
COMMENT ON COLUMN payments.client_name IS 'Nome do cliente que está pagando';
COMMENT ON COLUMN payments.client_email IS 'Email do cliente';
COMMENT ON COLUMN payments.client_phone IS 'Telefone do cliente';
COMMENT ON COLUMN payments.payment_method IS 'Método de pagamento: credit_card, pix ou boleto';
COMMENT ON COLUMN payments.installments IS 'Número de parcelas (para cartão de crédito)';
COMMENT ON COLUMN payments.status IS 'Status do pagamento';
COMMENT ON COLUMN payments.provider IS 'Provedor de pagamento utilizado';
COMMENT ON COLUMN payments.provider_payment_id IS 'ID do pagamento no provedor';
COMMENT ON COLUMN payments.provider_payment_url IS 'URL de pagamento do provedor';
COMMENT ON COLUMN payments.qr_code IS 'Código QR para pagamento PIX';
COMMENT ON COLUMN payments.qr_code_base64 IS 'QR Code em base64 para exibição';
COMMENT ON COLUMN payments.boleto_url IS 'URL do boleto bancário';
COMMENT ON COLUMN payments.expires_at IS 'Data de expiração do pagamento';
COMMENT ON COLUMN payments.paid_at IS 'Data e hora do pagamento';

-- Exemplo de inserção (remova os comentários para usar)
/*
INSERT INTO payments (
  professional_id,
  amount,
  description,
  client_name,
  client_email,
  client_phone,
  payment_method,
  installments,
  status,
  provider
) VALUES (
  'uuid-do-profissional',
  100.00,
  'Consulta médica',
  'João Silva',
  'joao@email.com',
  '11999999999',
  'credit_card',
  1,
  'pending',
  'mercadopago'
);
*/