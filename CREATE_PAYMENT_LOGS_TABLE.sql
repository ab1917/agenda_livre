-- ============================================================================
-- TABELA DE LOGS DE PAGAMENTO
-- Execute este SQL no painel do Supabase (SQL Editor)
-- ============================================================================

-- Criar tabela de logs de pagamento
CREATE TABLE IF NOT EXISTS payment_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  payment_id UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  details JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_payment_logs_payment_id ON payment_logs(payment_id);
CREATE INDEX IF NOT EXISTS idx_payment_logs_event_type ON payment_logs(event_type);
CREATE INDEX IF NOT EXISTS idx_payment_logs_created_at ON payment_logs(created_at);

-- Habilitar RLS (Row Level Security)
ALTER TABLE payment_logs ENABLE ROW LEVEL SECURITY;

-- Políticas para tabela payment_logs
CREATE POLICY "Profissionais podem ver seus logs de pagamento" ON payment_logs
  FOR SELECT
  USING (
    payment_id IN (
      SELECT id FROM payments WHERE professional_id IN (
        SELECT id FROM professionals WHERE user_id = auth.uid()
      )
    )
  );

-- Política para permitir acesso público de leitura (necessário para Edge Functions)
CREATE POLICY "Acesso público para Edge Functions - payment_logs" ON payment_logs
  FOR SELECT
  USING (true);

-- Política para permitir acesso público de escrita (necessário para Edge Functions)
CREATE POLICY "Acesso público para Edge Functions - payment_logs insert" ON payment_logs
  FOR INSERT
  WITH CHECK (true);

-- Comentários para documentação
COMMENT ON TABLE payment_logs IS 'Logs de eventos de pagamento';
COMMENT ON COLUMN payment_logs.payment_id IS 'ID do pagamento relacionado a este log';
COMMENT ON COLUMN payment_logs.event_type IS 'Tipo de evento: status_updated, webhook_received, etc.';
COMMENT ON COLUMN payment_logs.details IS 'Detalhes do evento em formato JSON';
COMMENT ON COLUMN payment_logs.created_at IS 'Data e hora de criação do log';

-- Função para limpar logs antigos (manter apenas 90 dias)
CREATE OR REPLACE FUNCTION cleanup_payment_logs()
RETURNS void AS $$
BEGIN
  DELETE FROM payment_logs
  WHERE created_at < NOW() - INTERVAL '90 days';
END;
$$ LANGUAGE plpgsql;

-- Criar um job para executar a limpeza diariamente
SELECT cron.schedule(
  'cleanup-payment-logs',
  '0 3 * * *', -- Executar às 3h da manhã todos os dias
  $$SELECT cleanup_payment_logs()$$
);

-- Exemplo de consulta para obter logs de um pagamento
/*
SELECT 
  pl.id,
  pl.event_type,
  pl.details,
  pl.created_at,
  p.provider,
  p.status,
  p.amount
FROM 
  payment_logs pl
JOIN 
  payments p ON pl.payment_id = p.id
WHERE 
  pl.payment_id = 'uuid-do-pagamento'
ORDER BY 
  pl.created_at DESC;
*/