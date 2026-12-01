-- ============================================================================
-- SISTEMA DE RENOVAÇÃO DE PLANOS E HISTÓRICO DE PAGAMENTOS
-- ============================================================================

-- 1. CRIAR TABELA DE HISTÓRICO DE PAGAMENTOS
CREATE TABLE IF NOT EXISTS payment_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subscription_id UUID REFERENCES subscriptions(id) ON DELETE SET NULL,
  stripe_payment_intent_id TEXT,
  stripe_invoice_id TEXT,
  stripe_subscription_id TEXT,
  amount DECIMAL(10,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'BRL',
  status TEXT NOT NULL CHECK (status IN ('pending', 'succeeded', 'failed', 'canceled', 'refunded')),
  payment_method_type TEXT, -- card, pix, boleto, etc
  plan_code TEXT NOT NULL,
  billing_period TEXT CHECK (billing_period IN ('monthly', 'yearly')),
  period_start TIMESTAMP WITH TIME ZONE,
  period_end TIMESTAMP WITH TIME ZONE,
  invoice_url TEXT,
  receipt_url TEXT,
  failure_reason TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. ATUALIZAR TABELA SUBSCRIPTIONS PARA SUPORTAR RENOVAÇÃO AUTOMÁTICA
ALTER TABLE subscriptions 
ADD COLUMN IF NOT EXISTS current_period_start TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS current_period_end TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS billing_cycle_anchor TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS cancel_at_period_end BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS canceled_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS trial_start TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS trial_end TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS next_billing_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS billing_period TEXT CHECK (billing_period IN ('monthly', 'yearly')) DEFAULT 'monthly',
ADD COLUMN IF NOT EXISTS auto_renewal BOOLEAN DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS payment_method_id TEXT,
ADD COLUMN IF NOT EXISTS last_payment_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS failed_payment_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS grace_period_end TIMESTAMP WITH TIME ZONE;

-- 3. CRIAR TABELA DE TENTATIVAS DE RENOVAÇÃO
CREATE TABLE IF NOT EXISTS subscription_renewal_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  attempt_number INTEGER NOT NULL DEFAULT 1,
  stripe_invoice_id TEXT,
  amount DECIMAL(10,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'BRL',
  status TEXT NOT NULL CHECK (status IN ('pending', 'succeeded', 'failed', 'retrying')),
  failure_reason TEXT,
  next_retry_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. FUNÇÃO PARA PROCESSAR PAGAMENTO RECORRENTE
CREATE OR REPLACE FUNCTION process_recurring_payment(
  p_stripe_invoice_id TEXT,
  p_stripe_subscription_id TEXT,
  p_amount DECIMAL,
  p_currency TEXT DEFAULT 'BRL',
  p_status TEXT DEFAULT 'succeeded',
  p_payment_method_type TEXT DEFAULT 'card',
  p_period_start TIMESTAMP WITH TIME ZONE DEFAULT NULL,
  p_period_end TIMESTAMP WITH TIME ZONE DEFAULT NULL,
  p_invoice_url TEXT DEFAULT NULL,
  p_receipt_url TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_subscription subscriptions%ROWTYPE;
  v_user_id UUID;
  v_plan_code TEXT;
  v_billing_period TEXT;
  v_payment_id UUID;
  v_result JSONB;
BEGIN
  -- Buscar assinatura
  SELECT * INTO v_subscription
  FROM subscriptions
  WHERE stripe_subscription_id = p_stripe_subscription_id;
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Subscription not found',
      'stripe_subscription_id', p_stripe_subscription_id
    );
  END IF;
  
  -- Buscar informações do plano
  SELECT p.code INTO v_plan_code
  FROM plans p
  WHERE p.id = v_subscription.plan_id;
  
  -- Determinar período de cobrança
  v_billing_period := COALESCE(v_subscription.billing_period, 'monthly');
  
  -- Inserir no histórico de pagamentos
  INSERT INTO payment_history (
    user_id,
    subscription_id,
    stripe_invoice_id,
    stripe_subscription_id,
    amount,
    currency,
    status,
    payment_method_type,
    plan_code,
    billing_period,
    period_start,
    period_end,
    invoice_url,
    receipt_url
  ) VALUES (
    v_subscription.user_id,
    v_subscription.id,
    p_stripe_invoice_id,
    p_stripe_subscription_id,
    p_amount,
    p_currency,
    p_status,
    p_payment_method_type,
    v_plan_code,
    v_billing_period,
    COALESCE(p_period_start, NOW()),
    COALESCE(p_period_end, NOW() + INTERVAL '1 month'),
    p_invoice_url,
    p_receipt_url
  ) RETURNING id INTO v_payment_id;
  
  -- Atualizar assinatura se pagamento foi bem-sucedido
  IF p_status = 'succeeded' THEN
    UPDATE subscriptions SET
      status = 'active',
      current_period_start = COALESCE(p_period_start, current_period_start, NOW()),
      current_period_end = COALESCE(p_period_end, 
        CASE 
          WHEN v_billing_period = 'yearly' THEN NOW() + INTERVAL '1 year'
          ELSE NOW() + INTERVAL '1 month'
        END
      ),
      next_billing_date = COALESCE(p_period_end,
        CASE 
          WHEN v_billing_period = 'yearly' THEN NOW() + INTERVAL '1 year'
          ELSE NOW() + INTERVAL '1 month'
        END
      ),
      last_payment_date = NOW(),
      failed_payment_count = 0,
      grace_period_end = NULL,
      updated_at = NOW()
    WHERE id = v_subscription.id;
    
    -- Criar/atualizar limites do plano
    PERFORM create_plan_limits_for_user(v_subscription.user_id, v_subscription.plan_id);
  ELSE
    -- Incrementar contador de falhas
    UPDATE subscriptions SET
      failed_payment_count = failed_payment_count + 1,
      grace_period_end = CASE 
        WHEN grace_period_end IS NULL THEN NOW() + INTERVAL '5 days'
        ELSE grace_period_end
      END,
      updated_at = NOW()
    WHERE id = v_subscription.id;
  END IF;
  
  RETURN jsonb_build_object(
    'success', true,
    'payment_id', v_payment_id,
    'subscription_id', v_subscription.id,
    'user_id', v_subscription.user_id,
    'status', p_status
  );
END;
$$;

-- 5. FUNÇÃO PARA OBTER HISTÓRICO DE PAGAMENTOS DO USUÁRIO
CREATE OR REPLACE FUNCTION get_user_payment_history(
  p_user_id UUID,
  p_limit INTEGER DEFAULT 50,
  p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
  id UUID,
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
  created_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    ph.id,
    ph.amount,
    ph.currency,
    ph.status,
    ph.payment_method_type,
    ph.plan_code,
    ph.billing_period,
    ph.period_start,
    ph.period_end,
    ph.invoice_url,
    ph.receipt_url,
    ph.created_at
  FROM payment_history ph
  WHERE ph.user_id = p_user_id
  ORDER BY ph.created_at DESC
  LIMIT p_limit
  OFFSET p_offset;
END;
$$;

-- 6. FUNÇÃO PARA VERIFICAR ASSINATURAS QUE PRECISAM DE RENOVAÇÃO
CREATE OR REPLACE FUNCTION check_subscriptions_for_renewal()
RETURNS TABLE (
  subscription_id UUID,
  user_id UUID,
  stripe_subscription_id TEXT,
  plan_code TEXT,
  next_billing_date TIMESTAMP WITH TIME ZONE,
  days_until_renewal INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    s.id,
    s.user_id,
    s.stripe_subscription_id,
    p.code,
    s.next_billing_date,
    EXTRACT(DAY FROM (s.next_billing_date - NOW()))::INTEGER
  FROM subscriptions s
  JOIN plans p ON s.plan_id = p.id
  WHERE s.status = 'active'
    AND s.auto_renewal = true
    AND s.next_billing_date IS NOT NULL
    AND s.next_billing_date <= NOW() + INTERVAL '3 days'
  ORDER BY s.next_billing_date ASC;
END;
$$;

-- 7. FUNÇÃO PARA CANCELAR ASSINATURA
CREATE OR REPLACE FUNCTION cancel_subscription(
  p_subscription_id UUID,
  p_cancel_immediately BOOLEAN DEFAULT FALSE,
  p_reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_subscription subscriptions%ROWTYPE;
  v_free_plan_id UUID;
BEGIN
  -- Buscar assinatura
  SELECT * INTO v_subscription
  FROM subscriptions
  WHERE id = p_subscription_id;
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Subscription not found'
    );
  END IF;
  
  -- Buscar plano gratuito
  SELECT id INTO v_free_plan_id
  FROM plans
  WHERE code = 'FREE';
  
  IF p_cancel_immediately THEN
    -- Cancelar imediatamente
    UPDATE subscriptions SET
      status = 'canceled',
      plan_id = v_free_plan_id,
      canceled_at = NOW(),
      auto_renewal = false,
      stripe_subscription_id = NULL,
      updated_at = NOW()
    WHERE id = p_subscription_id;
    
    -- Criar limites do plano gratuito
    PERFORM create_plan_limits_for_user(v_subscription.user_id, v_free_plan_id);
  ELSE
    -- Cancelar no final do período
    UPDATE subscriptions SET
      cancel_at_period_end = true,
      auto_renewal = false,
      updated_at = NOW()
    WHERE id = p_subscription_id;
  END IF;
  
  RETURN jsonb_build_object(
    'success', true,
    'subscription_id', p_subscription_id,
    'canceled_immediately', p_cancel_immediately
  );
END;
$$;

-- 8. FUNÇÃO PARA REATIVAR ASSINATURA
CREATE OR REPLACE FUNCTION reactivate_subscription(
  p_subscription_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE subscriptions SET
    cancel_at_period_end = false,
    auto_renewal = true,
    updated_at = NOW()
  WHERE id = p_subscription_id
    AND status IN ('active', 'past_due');
  
  IF FOUND THEN
    RETURN jsonb_build_object(
      'success', true,
      'subscription_id', p_subscription_id
    );
  ELSE
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Subscription not found or cannot be reactivated'
    );
  END IF;
END;
$$;

-- 9. TRIGGER PARA ATUALIZAR UPDATED_AT
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Aplicar trigger nas tabelas
DROP TRIGGER IF EXISTS update_payment_history_updated_at ON payment_history;
CREATE TRIGGER update_payment_history_updated_at
  BEFORE UPDATE ON payment_history
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_subscription_renewal_attempts_updated_at ON subscription_renewal_attempts;
CREATE TRIGGER update_subscription_renewal_attempts_updated_at
  BEFORE UPDATE ON subscription_renewal_attempts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- 10. POLÍTICAS DE SEGURANÇA (RLS)
ALTER TABLE payment_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_renewal_attempts ENABLE ROW LEVEL SECURITY;

-- Usuários podem ver apenas seus próprios pagamentos
CREATE POLICY "Users can view own payment history" ON payment_history
  FOR SELECT
  USING (auth.uid() = user_id);

-- Service role pode gerenciar tudo
CREATE POLICY "Service role can manage payment history" ON payment_history
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Usuários podem ver apenas suas próprias tentativas de renovação
CREATE POLICY "Users can view own renewal attempts" ON subscription_renewal_attempts
  FOR SELECT
  USING (auth.uid() = user_id);

-- Service role pode gerenciar tudo
CREATE POLICY "Service role can manage renewal attempts" ON subscription_renewal_attempts
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- 11. ÍNDICES PARA PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_payment_history_user_id ON payment_history(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_history_subscription_id ON payment_history(subscription_id);
CREATE INDEX IF NOT EXISTS idx_payment_history_stripe_invoice_id ON payment_history(stripe_invoice_id);
CREATE INDEX IF NOT EXISTS idx_payment_history_created_at ON payment_history(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_history_status ON payment_history(status);

CREATE INDEX IF NOT EXISTS idx_subscriptions_next_billing_date ON subscriptions(next_billing_date);
CREATE INDEX IF NOT EXISTS idx_subscriptions_auto_renewal ON subscriptions(auto_renewal);
CREATE INDEX IF NOT EXISTS idx_subscriptions_stripe_subscription_id ON subscriptions(stripe_subscription_id);

CREATE INDEX IF NOT EXISTS idx_renewal_attempts_subscription_id ON subscription_renewal_attempts(subscription_id);
CREATE INDEX IF NOT EXISTS idx_renewal_attempts_status ON subscription_renewal_attempts(status);

-- 12. COMENTÁRIOS PARA DOCUMENTAÇÃO
COMMENT ON TABLE payment_history IS 'Histórico completo de pagamentos de assinaturas';
COMMENT ON TABLE subscription_renewal_attempts IS 'Tentativas de renovação de assinaturas';

COMMENT ON COLUMN subscriptions.current_period_start IS 'Início do período atual de cobrança';
COMMENT ON COLUMN subscriptions.current_period_end IS 'Fim do período atual de cobrança';
COMMENT ON COLUMN subscriptions.next_billing_date IS 'Data da próxima cobrança';
COMMENT ON COLUMN subscriptions.billing_period IS 'Período de cobrança: monthly ou yearly';
COMMENT ON COLUMN subscriptions.auto_renewal IS 'Se a assinatura renova automaticamente';
COMMENT ON COLUMN subscriptions.cancel_at_period_end IS 'Se deve cancelar no final do período';
COMMENT ON COLUMN subscriptions.failed_payment_count IS 'Número de falhas consecutivas de pagamento';
COMMENT ON COLUMN subscriptions.grace_period_end IS 'Fim do período de carência após falha de pagamento';

-- ============================================================================
-- SISTEMA DE RENOVAÇÃO CRIADO COM SUCESSO!
-- ============================================================================