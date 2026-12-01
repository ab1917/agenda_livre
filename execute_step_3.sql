-- ============================================================================
-- PASSO 3: CRIAR FUNÇÕES DE CONSULTA
-- ============================================================================
-- Execute este bloco APÓS os Passos 1 e 2 terem funcionado

-- Função para obter último pagamento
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

-- Função para histórico de pagamentos (compatível com PaymentHistory.tsx)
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
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    sp.id,
    sp.stripe_payment_intent_id,
    NULL::TEXT as stripe_invoice_id,
    (sp.amount_cents::DECIMAL / 100) as amount,
    sp.currency,
    sp.status,
    'card'::TEXT as payment_method_type,
    sp.plan_name as plan_code,
    sp.billing_period,
    sp.period_start,
    sp.period_end,
    sp.invoice_url,
    sp.receipt_url,
    sp.created_at,
    sp.failure_reason
  FROM stripe_payments sp
  WHERE sp.user_id = p_user_id
  ORDER BY sp.payment_date DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;

-- Conceder permissões
GRANT EXECUTE ON FUNCTION get_last_stripe_payment(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION get_last_stripe_payment(UUID) TO authenticated;

GRANT EXECUTE ON FUNCTION get_user_payment_history(UUID, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION get_user_payment_history(UUID, INTEGER) TO authenticated;