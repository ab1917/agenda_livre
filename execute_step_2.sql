-- ============================================================================
-- PASSO 2: CRIAR FUNÇÃO PARA REGISTRAR PAGAMENTO DO STRIPE
-- ============================================================================
-- Execute este bloco APÓS o Passo 1 ter funcionado

CREATE OR REPLACE FUNCTION register_stripe_payment(
  p_user_id UUID,
  p_stripe_payment_intent_id TEXT,
  p_amount_cents INTEGER,
  p_status TEXT,
  p_plan_name TEXT,
  p_payment_date TIMESTAMP WITH TIME ZONE,
  p_billing_period TEXT DEFAULT 'monthly',
  p_stripe_subscription_id TEXT DEFAULT NULL,
  p_stripe_customer_id TEXT DEFAULT NULL,
  p_plan_id UUID DEFAULT NULL,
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
  -- Buscar último pagamento bem-sucedido do usuário
  SELECT * INTO last_payment_record
  FROM stripe_payments 
  WHERE user_id = p_user_id 
    AND status = 'succeeded'
  ORDER BY payment_date DESC 
  LIMIT 1;
  
  -- Calcular período baseado no último pagamento
  IF last_payment_record IS NOT NULL THEN
    period_start := last_payment_record.period_end;
    period_end := calculate_next_billing_date(last_payment_record.payment_date, p_billing_period);
  ELSE
    -- Primeiro pagamento
    period_start := p_payment_date;
    IF p_billing_period = 'yearly' THEN
      period_end := p_payment_date + INTERVAL '1 year';
    ELSE
      period_end := p_payment_date + INTERVAL '1 month';
    END IF;
  END IF;
  
  -- Calcular próxima cobrança
  next_billing := calculate_next_billing_date(p_payment_date, p_billing_period);
  
  -- Inserir pagamento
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
    'brl',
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
  
  -- Atualizar plan_limits (manter compatibilidade)
  IF p_status = 'succeeded' THEN
    UPDATE plan_limits 
    SET 
      current_period_start = period_start,
      current_period_end = period_end,
      updated_at = NOW()
    WHERE user_id = p_user_id;
  END IF;
  
  RETURN payment_id;
END;
$$ LANGUAGE plpgsql;

-- Conceder permissões
GRANT EXECUTE ON FUNCTION register_stripe_payment(UUID, TEXT, INTEGER, TEXT, TEXT, TIMESTAMP WITH TIME ZONE, TEXT, TEXT, TEXT, UUID, JSONB) TO service_role;