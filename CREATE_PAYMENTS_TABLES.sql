-- ============================================================================
-- TABELAS PARA SISTEMA DE PAGAMENTO
-- Execute este SQL no painel do Supabase (SQL Editor)
-- ============================================================================

-- Tabela de pagamentos
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
  professional_id UUID NOT NULL REFERENCES professionals(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('pagbank', 'mercadopago')),
  external_payment_id TEXT,
  payment_link TEXT,
  amount DECIMAL(10,2) NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed', 'cancelled', 'refunded')),
  payment_method TEXT CHECK (payment_method IN ('pix', 'credit_card', 'boleto', 'cash', 'other')),
  installments INTEGER DEFAULT 1 CHECK (installments > 0),
  webhook_data JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de logs de webhooks para auditoria
CREATE TABLE IF NOT EXISTS payment_webhooks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  provider TEXT NOT NULL CHECK (provider IN ('pagbank', 'mercadopago')),
  webhook_data JSONB NOT NULL,
  processed BOOLEAN DEFAULT false,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_payments_appointment_id ON payments(appointment_id);
CREATE INDEX IF NOT EXISTS idx_payments_professional_id ON payments(professional_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_created_at ON payments(created_at);
CREATE INDEX IF NOT EXISTS idx_payment_webhooks_provider ON payment_webhooks(provider);
CREATE INDEX IF NOT EXISTS idx_payment_webhooks_processed ON payment_webhooks(processed);

-- Habilitar RLS (Row Level Security)
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_webhooks ENABLE ROW LEVEL SECURITY;

-- Políticas para tabela payments
CREATE POLICY "Profissionais podem ver seus pagamentos" ON payments
  FOR SELECT
  USING (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Profissionais podem inserir seus pagamentos" ON payments
  FOR INSERT
  WITH CHECK (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Profissionais podem atualizar seus pagamentos" ON payments
  FOR UPDATE
  USING (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  );

-- Política para permitir acesso público de leitura (necessário para Edge Functions)
CREATE POLICY "Acesso público para Edge Functions - payments" ON payments
  FOR SELECT
  USING (true);

-- Política para permitir acesso público de escrita (necessário para Edge Functions)
CREATE POLICY "Acesso público para Edge Functions - payments insert" ON payments
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Acesso público para Edge Functions - payments update" ON payments
  FOR UPDATE
  USING (true);

-- Políticas para tabela payment_webhooks (apenas Edge Functions devem acessar)
CREATE POLICY "Acesso público para Edge Functions - webhooks" ON payment_webhooks
  FOR SELECT
  USING (true);

CREATE POLICY "Acesso público para Edge Functions - webhooks insert" ON payment_webhooks
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Acesso público para Edge Functions - webhooks update" ON payment_webhooks
  FOR UPDATE
  USING (true);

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
COMMENT ON TABLE payments IS 'Registros de pagamentos dos agendamentos';
COMMENT ON COLUMN payments.appointment_id IS 'ID do agendamento relacionado a este pagamento';
COMMENT ON COLUMN payments.professional_id IS 'ID do profissional que receberá o pagamento';
COMMENT ON COLUMN payments.provider IS 'Provedor de pagamento: pagbank ou mercadopago';
COMMENT ON COLUMN payments.external_payment_id IS 'ID do pagamento no sistema do provedor';
COMMENT ON COLUMN payments.payment_link IS 'Link para a página de pagamento';
COMMENT ON COLUMN payments.amount IS 'Valor do pagamento';
COMMENT ON COLUMN payments.status IS 'Status do pagamento: pending, paid, failed, cancelled, refunded';
COMMENT ON COLUMN payments.payment_method IS 'Método de pagamento: pix, credit_card, boleto, cash, other';
COMMENT ON COLUMN payments.installments IS 'Número de parcelas (para cartão de crédito)';
COMMENT ON COLUMN payments.webhook_data IS 'Dados recebidos do webhook do provedor';

COMMENT ON TABLE payment_webhooks IS 'Log de webhooks recebidos dos provedores de pagamento';
COMMENT ON COLUMN payment_webhooks.provider IS 'Provedor que enviou o webhook: pagbank ou mercadopago';
COMMENT ON COLUMN payment_webhooks.webhook_data IS 'Dados brutos recebidos no webhook';
COMMENT ON COLUMN payment_webhooks.processed IS 'Se o webhook foi processado com sucesso';
COMMENT ON COLUMN payment_webhooks.error_message IS 'Mensagem de erro caso o processamento tenha falhado';

-- Função para atualizar o status do agendamento quando o pagamento é confirmado
CREATE OR REPLACE FUNCTION update_appointment_on_payment_status()
RETURNS TRIGGER AS $$
BEGIN
  -- Se o status do pagamento mudou para 'paid', atualizar o agendamento
  IF NEW.status = 'paid' AND (OLD.status IS NULL OR OLD.status != 'paid') THEN
    UPDATE appointments
    SET 
      status = 'confirmed',
      payment_status = 'paid',
      updated_at = NOW()
    WHERE id = NEW.appointment_id;
  END IF;
  
  -- Se o status do pagamento mudou para 'cancelled' ou 'failed', atualizar o agendamento
  IF NEW.status IN ('cancelled', 'failed') AND (OLD.status IS NULL OR OLD.status NOT IN ('cancelled', 'failed')) THEN
    UPDATE appointments
    SET 
      payment_status = NEW.status,
      updated_at = NOW()
    WHERE id = NEW.appointment_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para atualizar o agendamento quando o status do pagamento muda
DROP TRIGGER IF EXISTS trigger_update_appointment_on_payment_status ON payments;
CREATE TRIGGER trigger_update_appointment_on_payment_status
  AFTER UPDATE OF status ON payments
  FOR EACH ROW
  EXECUTE FUNCTION update_appointment_on_payment_status();