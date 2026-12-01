-- Criar tabela para registrar pagamentos do Stripe
-- Esta tabela armazenará o histórico de pagamentos para calcular ciclos de cobrança corretos

CREATE TABLE IF NOT EXISTS stripe_payments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  stripe_payment_intent_id TEXT UNIQUE NOT NULL,
  stripe_subscription_id TEXT,
  stripe_customer_id TEXT,
  
  -- Dados do pagamento
  amount_cents INTEGER NOT NULL, -- Valor em centavos
  currency TEXT NOT NULL DEFAULT 'brl',
  status TEXT NOT NULL, -- succeeded, failed, pending, etc.
  
  -- Dados do plano
  plan_id UUID REFERENCES plans(id),
  plan_name TEXT,
  billing_period TEXT NOT NULL DEFAULT 'monthly', -- monthly, yearly
  
  -- Datas importantes
  payment_date TIMESTAMP WITH TIME ZONE NOT NULL,
  period_start TIMESTAMP WITH TIME ZONE NOT NULL,
  period_end TIMESTAMP WITH TIME ZONE NOT NULL,
  next_billing_date TIMESTAMP WITH TIME ZONE,
  
  -- Metadados do Stripe
  stripe_metadata JSONB,
  
  -- Controle
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_stripe_payments_user_id ON stripe_payments(user_id);
CREATE INDEX IF NOT EXISTS idx_stripe_payments_payment_date ON stripe_payments(payment_date);
CREATE INDEX IF NOT EXISTS idx_stripe_payments_stripe_payment_intent_id ON stripe_payments(stripe_payment_intent_id);
CREATE INDEX IF NOT EXISTS idx_stripe_payments_stripe_subscription_id ON stripe_payments(stripe_subscription_id);
CREATE INDEX IF NOT EXISTS idx_stripe_payments_status ON stripe_payments(status);
CREATE INDEX IF NOT EXISTS idx_stripe_payments_next_billing_date ON stripe_payments(next_billing_date);

-- Índice composto para consultas de ciclo de cobrança
CREATE INDEX IF NOT EXISTS idx_stripe_payments_user_billing ON stripe_payments(user_id, payment_date DESC, status);

-- Comentários explicativos
COMMENT ON TABLE stripe_payments IS 'Registra todos os pagamentos realizados via Stripe para calcular ciclos de cobrança corretos';
COMMENT ON COLUMN stripe_payments.payment_date IS 'Data em que o pagamento foi realizado com sucesso';
COMMENT ON COLUMN stripe_payments.period_start IS 'Início do período coberto por este pagamento';
COMMENT ON COLUMN stripe_payments.period_end IS 'Fim do período coberto por este pagamento';
COMMENT ON COLUMN stripe_payments.next_billing_date IS 'Data calculada para a próxima cobrança (mesmo dia do mês)';
COMMENT ON COLUMN stripe_payments.billing_period IS 'Período de cobrança: monthly ou yearly';

-- Habilitar RLS
ALTER TABLE stripe_payments ENABLE ROW LEVEL SECURITY;

-- Política para usuários autenticados (só podem ver seus próprios pagamentos)
CREATE POLICY "Users can view own payments" ON stripe_payments
  FOR SELECT USING (auth.uid() = user_id);

-- Política para service_role (acesso total)
CREATE POLICY "Service role can manage all payments" ON stripe_payments
  FOR ALL USING (auth.role() = 'service_role');

-- Função para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_stripe_payments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para atualizar updated_at
CREATE TRIGGER trigger_update_stripe_payments_updated_at
  BEFORE UPDATE ON stripe_payments
  FOR EACH ROW
  EXECUTE FUNCTION update_stripe_payments_updated_at();

-- Função para calcular próxima data de cobrança mantendo o mesmo dia do mês
CREATE OR REPLACE FUNCTION calculate_next_billing_date(
  last_payment_date TIMESTAMP WITH TIME ZONE,
  billing_period TEXT DEFAULT 'monthly'
)
RETURNS TIMESTAMP WITH TIME ZONE AS $$
DECLARE
  payment_day INTEGER;
  next_billing TIMESTAMP WITH TIME ZONE;
  target_month INTEGER;
  target_year INTEGER;
  last_day_of_month INTEGER;
  adjusted_day INTEGER;
BEGIN
  -- Extrair o dia do último pagamento
  payment_day := EXTRACT(DAY FROM last_payment_date);
  
  -- Calcular próxima data baseada no período
  IF billing_period = 'yearly' THEN
    next_billing := last_payment_date + INTERVAL '1 year';
  ELSE
    next_billing := last_payment_date + INTERVAL '1 month';
  END IF;
  
  -- Ajustar para o mesmo dia do mês (lidar com meses com diferentes números de dias)
  target_month := EXTRACT(MONTH FROM next_billing);
  target_year := EXTRACT(YEAR FROM next_billing);
  
  -- Encontrar o último dia do mês de destino
  last_day_of_month := EXTRACT(DAY FROM (DATE_TRUNC('month', next_billing) + INTERVAL '1 month - 1 day'));
  
  -- Ajustar o dia se necessário
  adjusted_day := LEAST(payment_day, last_day_of_month);
  
  -- Construir a data final
  next_billing := MAKE_DATE(target_year, target_month, adjusted_day)::TIMESTAMP WITH TIME ZONE;
  
  RETURN next_billing;
END;
$$ LANGUAGE plpgsql;

-- Função para registrar um pagamento do Stripe
CREATE OR REPLACE FUNCTION register_stripe_payment(
  p_user_id UUID,
  p_stripe_payment_intent_id TEXT,
  p_stripe_subscription_id TEXT,
  p_stripe_customer_id TEXT,
  p_amount_cents INTEGER,
  p_currency TEXT,
  p_status TEXT,
  p_plan_id UUID,
  p_plan_name TEXT,
  p_billing_period TEXT,
  p_payment_date TIMESTAMP WITH TIME ZONE,
  p_stripe_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID AS $$
DECLARE
  payment_id UUID;
  period_start TIMESTAMP WITH TIME ZONE;
  period_end TIMESTAMP WITH TIME ZONE;
  next_billing TIMESTAMP WITH TIME ZONE;
  last_payment_record RECORD;
BEGIN
  -- Buscar último pagamento bem-sucedido do usuário para manter consistência do ciclo
  SELECT * INTO last_payment_record
  FROM stripe_payments 
  WHERE user_id = p_user_id 
    AND status = 'succeeded'
  ORDER BY payment_date DESC 
  LIMIT 1;
  
  -- Calcular período baseado no último pagamento ou usar a data atual como base
  IF last_payment_record IS NOT NULL THEN
    -- Manter consistência com o ciclo anterior
    period_start := last_payment_record.period_end;
    period_end := calculate_next_billing_date(last_payment_record.payment_date, p_billing_period);
  ELSE
    -- Primeiro pagamento - usar data do pagamento como base
    period_start := p_payment_date;
    IF p_billing_period = 'yearly' THEN
      period_end := p_payment_date + INTERVAL '1 year';
    ELSE
      period_end := p_payment_date + INTERVAL '1 month';
    END IF;
  END IF;
  
  -- Calcular próxima cobrança
  next_billing := calculate_next_billing_date(p_payment_date, p_billing_period);
  
  -- Inserir o registro de pagamento
  INSERT INTO stripe_payments (
    user_id,
    stripe_payment_intent_id,
    stripe_subscription_id,
    stripe_customer_id,
    amount_cents,
    currency,
    status,
    plan_id,
    plan_name,
    billing_period,
    payment_date,
    period_start,
    period_end,
    next_billing_date,
    stripe_metadata
  ) VALUES (
    p_user_id,
    p_stripe_payment_intent_id,
    p_stripe_subscription_id,
    p_stripe_customer_id,
    p_amount_cents,
    p_currency,
    p_status,
    p_plan_id,
    p_plan_name,
    p_billing_period,
    p_payment_date,
    period_start,
    period_end,
    next_billing,
    p_stripe_metadata
  )
  ON CONFLICT (stripe_payment_intent_id) 
  DO UPDATE SET
    status = EXCLUDED.status,
    updated_at = NOW()
  RETURNING id INTO payment_id;
  
  -- Atualizar plan_limits com as novas datas de período
  UPDATE plan_limits 
  SET 
    current_period_start = period_start,
    current_period_end = period_end,
    updated_at = NOW()
  WHERE user_id = p_user_id;
  
  RETURN payment_id;
END;
$$ LANGUAGE plpgsql;

-- Função para obter último pagamento de um usuário
CREATE OR REPLACE FUNCTION get_last_stripe_payment(p_user_id UUID)
RETURNS TABLE (
  payment_id UUID,
  payment_date TIMESTAMP WITH TIME ZONE,
  period_start TIMESTAMP WITH TIME ZONE,
  period_end TIMESTAMP WITH TIME ZONE,
  next_billing_date TIMESTAMP WITH TIME ZONE,
  amount_cents INTEGER,
  plan_name TEXT,
  billing_period TEXT,
  days_until_next_billing INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    sp.id,
    sp.payment_date,
    sp.period_start,
    sp.period_end,
    sp.next_billing_date,
    sp.amount_cents,
    sp.plan_name,
    sp.billing_period,
    EXTRACT(DAY FROM (sp.next_billing_date - NOW()))::INTEGER as days_until_next_billing
  FROM stripe_payments sp
  WHERE sp.user_id = p_user_id 
    AND sp.status = 'succeeded'
  ORDER BY sp.payment_date DESC
  LIMIT 1;
END;
$$ LANGUAGE plpgsql;

-- Conceder permissões
GRANT ALL ON stripe_payments TO service_role;
GRANT SELECT ON stripe_payments TO authenticated;

-- Conceder permissões na sequência (se existir)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_class WHERE relname = 'stripe_payments_id_seq') THEN
    GRANT USAGE ON SEQUENCE stripe_payments_id_seq TO service_role;
    GRANT USAGE ON SEQUENCE stripe_payments_id_seq TO authenticated;
  END IF;
END $$;

-- Conceder permissões nas funções
GRANT EXECUTE ON FUNCTION calculate_next_billing_date(TIMESTAMP WITH TIME ZONE, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION calculate_next_billing_date(TIMESTAMP WITH TIME ZONE, TEXT) TO authenticated;

GRANT EXECUTE ON FUNCTION register_stripe_payment(UUID, TEXT, TEXT, TEXT, INTEGER, TEXT, TEXT, UUID, TEXT, TEXT, TIMESTAMP WITH TIME ZONE, JSONB) TO service_role;

GRANT EXECUTE ON FUNCTION get_last_stripe_payment(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION get_last_stripe_payment(UUID) TO authenticated;

-- Verificar se a tabela foi criada corretamente
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'stripe_payments' 
ORDER BY ordinal_position;