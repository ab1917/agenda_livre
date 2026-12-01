-- ============================================================================
-- EXECUTE UMA FUNÇÃO POR VEZ - COPIE E COLE CADA BLOCO SEPARADAMENTE
-- ============================================================================

-- BLOCO 1: Função para registrar pagamento (EXECUTE PRIMEIRO)
CREATE OR REPLACE FUNCTION register_stripe_payment(
  p_user_id UUID,
  p_stripe_payment_intent_id TEXT,
  p_amount_cents INTEGER,
  p_status TEXT,
  p_plan_name TEXT,
  p_payment_date TIMESTAMP WITH TIME ZONE,
  p_billing_period TEXT DEFAULT 'monthly'
)
RETURNS UUID
LANGUAGE plpgsql
AS $$
DECLARE
  payment_id UUID;
  period_start TIMESTAMP WITH TIME ZONE;
  period_end TIMESTAMP WITH TIME ZONE;
  next_billing TIMESTAMP WITH TIME ZONE;
BEGIN
  period_start := p_payment_date;
  
  IF p_billing_period = 'yearly' THEN
    period_end := p_payment_date + INTERVAL '1 year';
  ELSE
    period_end := p_payment_date + INTERVAL '1 month';
  END IF;
  
  next_billing := calculate_next_billing_date(p_payment_date, p_billing_period);
  
  INSERT INTO stripe_payments (
    user_id, stripe_payment_intent_id, amount_cents, currency, status,
    plan_name, billing_period, payment_date, period_start, period_end, next_billing_date
  ) VALUES (
    p_user_id, p_stripe_payment_intent_id, p_amount_cents, 'brl', p_status,
    p_plan_name, p_billing_period, p_payment_date, period_start, period_end, next_billing
  )
  ON CONFLICT (stripe_payment_intent_id) 
  DO UPDATE SET status = EXCLUDED.status, updated_at = NOW()
  RETURNING id INTO payment_id;
  
  RETURN payment_id;
END;
$$;