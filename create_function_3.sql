-- BLOCO 3: Função para histórico de pagamentos (EXECUTE TERCEIRO)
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
$$;