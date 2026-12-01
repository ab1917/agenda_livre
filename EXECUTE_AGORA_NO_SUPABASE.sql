-- ============================================================================
-- EXECUTE ESTE ARQUIVO NO SUPABASE SQL EDITOR
-- ============================================================================
-- Apenas as 3 funções que faltam, com sintaxe simplificada

-- 1. FUNÇÃO PARA REGISTRAR PAGAMENTO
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

-- 2. FUNÇÃO PARA OBTER ÚLTIMO PAGAMENTO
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
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    sp.id, sp.payment_date, sp.period_start, sp.period_end, sp.next_billing_date,
    sp.amount_cents, sp.plan_name, sp.billing_period,
    EXTRACT(DAY FROM (sp.next_billing_date - NOW()))::INTEGER as days_until_next_billing
  FROM stripe_payments sp
  WHERE sp.user_id = p_user_id AND sp.status = 'succeeded'
  ORDER BY sp.payment_date DESC LIMIT 1;
END;
$$;

-- 3. FUNÇÃO PARA HISTÓRICO DE PAGAMENTOS
CREATE OR REPLACE FUNCTION get_user_payment_history(
  p_user_id UUID,
  p_limit INTEGER DEFAULT 50
)
RETURNS TABLE (
  id UUID,
  stripe_payment_intent_id TEXT,
  stripe_invoice_id TEXT,
  amount DECIMAL,
  currency TEXT,
  status TEXT,
  payment_method_type TEXT,
  plan_code TEXT,
  billing_period TEXT,
  period_start TIMESTAMP WITH TIME ZONE,
  period_end TIMESTAMP WITH TIME ZONE,
  invoice_url TEXT,
  receipt_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE,
  failure_reason TEXT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    sp.id, sp.stripe_payment_intent_id, NULL::TEXT as stripe_invoice_id,
    (sp.amount_cents::DECIMAL / 100) as amount, sp.currency, sp.status,
    'card'::TEXT as payment_method_type, sp.plan_name as plan_code, sp.billing_period,
    sp.period_start, sp.period_end, sp.invoice_url, sp.receipt_url,
    sp.created_at, sp.failure_reason
  FROM stripe_payments sp
  WHERE sp.user_id = p_user_id
  ORDER BY sp.payment_date DESC LIMIT p_limit;
END;
$$;

-- 4. CONCEDER PERMISSÕES
GRANT EXECUTE ON FUNCTION register_stripe_payment(UUID, TEXT, INTEGER, TEXT, TEXT, TIMESTAMP WITH TIME ZONE, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION get_last_stripe_payment(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION get_last_stripe_payment(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_payment_history(UUID, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION get_user_payment_history(UUID, INTEGER) TO authenticated;

-- 5. TESTE FINAL
SELECT 'Todas as funções criadas com sucesso!' as resultado; stripe_payments sp
  WHERE sp.user_id = p_user_id
  ORDER BY sp.payment_date DESC
  LIMIT p_limit;
END;
$$;

-- 4. CONCEDER PERMISSÕES
GRANT EXECUTE ON FUNCTION register_stripe_payment(UUID, TEXT, INTEGER, TEXT, TEXT, TIMESTAMP WITH TIME ZONE, TEXT, TEXT, TEXT, UUID, JSONB) TO service_role;

GRANT EXECUTE ON FUNCTION get_last_stripe_payment(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION get_last_stripe_payment(UUID) TO