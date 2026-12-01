-- ============================================================================
-- SETUP COMPLETO DO SISTEMA DE HISTÓRICO DE PAGAMENTOS DO STRIPE
-- ============================================================================

-- Este script cria toda a infraestrutura necessária para o histórico de pagamentos
-- baseado nos webhooks do Stripe, mantendo compatibilidade com o sistema atual (plan_limits)

BEGIN;

-- ============================================================================
-- 1. GARANTIR QUE A TABELA STRIPE_PAYMENTS EXISTE COM ESTRUTURA CORRETA
-- ============================================================================

-- Verificar se a tabela existe e criar se necessário
CREATE TABLE IF NOT EXISTS stripe_payments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  stripe_payment_intent_id TEXT UNIQUE NOT NULL,
  stripe_subscription_id TEXT,
  stripe_customer_id TEXT,
  
  -- Dados do pagamento
  amount_cents INTEGER NOT NULL, -- Valor em centavos
  currency TEXT NOT NULL DEFAULT 'brl',
  status TEXT NOT NULL, -- succeeded, failed, pending, canceled
  
  -- Dados do plano
  plan_id UUID REFERENCES plans(id),
  plan_name TEXT,
  billing_period TEXT NOT NULL DEFAULT 'monthly', -- monthly, yearly
  
  -- Datas importantes para ciclo de cobrança
  payment_date TIMESTAMP WITH TIME ZONE NOT NULL,
  period_start TIMESTAMP WITH TIME ZONE NOT NULL,
  period_end TIMESTAMP WITH TIME ZONE NOT NULL,
  next_billing_date TIMESTAMP WITH TIME ZONE,
  
  -- URLs do Stripe para documentos
  invoice_url TEXT,
  receipt_url TEXT,
  failure_reason TEXT,
  
  -- Metadados do Stripe
  stripe_metadata JSONB DEFAULT '{}'::jsonb,
  
  -- Controle
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- 2. CRIAR ÍNDICES OTIMIZADOS PARA PERFORMANCE
-- ============================================================================

-- Índices básicos
CREATE INDEX IF NOT EXISTS idx_stripe_payments_user_id ON stripe_payments(user_id);
CREATE INDEX IF NOT EXISTS idx_stripe_payments_payment_date ON stripe_payments(payment_date DESC);
CREATE INDEX IF NOT EXISTS idx_stripe_payments_stripe_payment_intent_id ON stripe_payments(stripe_payment_intent_id);
CREATE INDEX IF NOT EXISTS idx_stripe_payments_stripe_subscription_id ON stripe_payments(stripe_subscription_id);
CREATE INDEX IF NOT EXISTS idx_stripe_payments_status ON stripe_payments(status);
CREATE INDEX IF NOT EXISTS idx_stripe_payments_next_billing_date ON stripe_payments(next_billing_date);

-- Índices compostos para consultas específicas
CREATE INDEX IF NOT EXISTS idx_stripe_payments_user_status_date 
ON stripe_payments(user_id, status, payment_date DESC);

CREATE INDEX IF NOT EXISTS idx_stripe_payments_user_billing_cycle 
ON stripe_payments(user_id, payment_date DESC, status) 
WHERE status = 'succeeded';

-- ============================================================================
-- 3. HABILITAR RLS E CRIAR POLÍTICAS DE SEGURANÇA
-- ============================================================================

ALTER TABLE stripe_payments ENABLE ROW LEVEL SECURITY;

-- Remover políticas existentes se houver
DROP POLICY IF EXISTS "Users can view own payments" ON stripe_payments;
DROP POLICY IF EXISTS "Service role can manage all payments" ON stripe_payments;

-- Política para usuários autenticados (só podem ver seus próprios pagamentos)
CREATE POLICY "Users can view own payments" ON stripe_payments
  FOR SELECT USING (auth.uid() = user_id);

-- Política para service_role (acesso total)
CREATE POLICY "Service role can manage all payments" ON stripe_payments
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- 4. CRIAR TABELA DE LOGS DE WEBHOOK PARA AUDITORIA
-- ============================================================================

CREATE TABLE IF NOT EXISTS stripe_webhook_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  webhook_id TEXT,
  event_type TEXT NOT NULL,
  stripe_event_id TEXT,
  processing_status TEXT NOT NULL DEFAULT 'received', -- received, processing, completed, failed
  payload JSONB,
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  processed_at TIMESTAMP WITH TIME ZONE
);

-- Índices para logs de webhook
CREATE INDEX IF NOT EXISTS idx_stripe_webhook_logs_event_type ON stripe_webhook_logs(event_type);
CREATE INDEX IF NOT EXISTS idx_stripe_webhook_logs_status ON stripe_webhook_logs(processing_status);
CREATE INDEX IF NOT EXISTS idx_stripe_webhook_logs_created_at ON stripe_webhook_logs(created_at DESC);

-- RLS para logs de webhook (apenas service_role)
ALTER TABLE stripe_webhook_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role can manage webhook logs" ON stripe_webhook_logs
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ============================================================================
-- 5. FUNÇÃO PARA ATUALIZAR UPDATED_AT AUTOMATICAMENTE
-- ============================================================================

CREATE OR REPLACE FUNCTION update_stripe_payments_updated_at()
RETURNS TRIGGER AS $
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$ LANGUAGE plpgsql;

-- Trigger para atualizar updated_at
DROP TRIGGER IF EXISTS trigger_update_stripe_payments_updated_at ON stripe_payments;
CREATE TRIGGER trigger_update_stripe_payments_updated_at
  BEFORE UPDATE ON stripe_payments
  FOR EACH ROW
  EXECUTE FUNCTION update_stripe_payments_updated_at();

-- ============================================================================
-- 6. FUNÇÃO PARA CALCULAR PRÓXIMA DATA DE COBRANÇA (MANTÉM MESMO DIA DO MÊS)
-- ============================================================================

CREATE OR REPLACE FUNCTION calculate_next_billing_date(
  last_payment_date TIMESTAMP WITH TIME ZONE,
  billing_period TEXT DEFAULT 'monthly'
)
RETURNS TIMESTAMP WITH TIME ZONE AS $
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
  
  -- Ajustar o dia se necessário (ex: 31 de janeiro → 28 de fevereiro)
  adjusted_day := LEAST(payment_day, last_day_of_month);
  
  -- Construir a data final
  next_billing := MAKE_DATE(target_year, target_month, adjusted_day)::TIMESTAMP WITH TIME ZONE;
  
  RETURN next_billing;
END;
$ LANGUAGE plpgsql;

-- ============================================================================
-- 7. FUNÇÃO PARA REGISTRAR PAGAMENTO DO STRIPE
-- ============================================================================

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
  p_invoice_url TEXT DEFAULT NULL,
  p_receipt_url TEXT DEFAULT NULL,
  p_failure_reason TEXT DEFAULT NULL,
  p_stripe_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID AS $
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
    invoice_url,
    receipt_url,
    failure_reason,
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
    p_invoice_url,
    p_receipt_url,
    p_failure_reason,
    p_stripe_metadata
  )
  ON CONFLICT (stripe_payment_intent_id) 
  DO UPDATE SET
    status = EXCLUDED.status,
    invoice_url = EXCLUDED.invoice_url,
    receipt_url = EXCLUDED.receipt_url,
    failure_reason = EXCLUDED.failure_reason,
    updated_at = NOW()
  RETURNING id INTO payment_id;
  
  -- Atualizar plan_limits com as novas datas de período (manter compatibilidade)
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
$ LANGUAGE plpgsql;

-- ============================================================================
-- 8. FUNÇÃO PARA OBTER ÚLTIMO PAGAMENTO DE UM USUÁRIO
-- ============================================================================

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
) AS $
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
$ LANGUAGE plpgsql;

-- ============================================================================
-- 9. FUNÇÃO PARA OBTER HISTÓRICO DE PAGAMENTOS DO USUÁRIO
-- ============================================================================

CREATE OR REPLACE FUNCTION get_user_payment_history(
  p_user_id UUID,
  p_limit INTEGER DEFAULT 50,
  p_offset INTEGER DEFAULT 0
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
  failure_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE
) AS $
BEGIN
  RETURN QUERY
  SELECT 
    sp.id,
    sp.stripe_payment_intent_id,
    NULL::TEXT as stripe_invoice_id, -- Compatibilidade com payment_history
    (sp.amount_cents::DECIMAL / 100) as amount,
    sp.currency,
    sp.status,
    'card'::TEXT as payment_method_type, -- Valor padrão
    sp.plan_name as plan_code,
    sp.billing_period,
    sp.period_start,
    sp.period_end,
    sp.invoice_url,
    sp.receipt_url,
    sp.failure_reason,
    sp.created_at
  FROM stripe_payments sp
  WHERE sp.user_id = p_user_id
  ORDER BY sp.payment_date DESC
  LIMIT p_limit
  OFFSET p_offset;
END;
$ LANGUAGE plpgsql;

-- ============================================================================
-- 10. FUNÇÃO PARA MIGRAR DADOS DA PLAN_LIMITS PARA STRIPE_PAYMENTS
-- ============================================================================

CREATE OR REPLACE FUNCTION migrate_plan_limits_to_stripe_payments()
RETURNS TABLE (
  migrated_count INTEGER,
  skipped_count INTEGER,
  error_count INTEGER
) AS $
DECLARE
  plan_limit_record RECORD;
  migrated_count INTEGER := 0;
  skipped_count INTEGER := 0;
  error_count INTEGER := 0;
  existing_payments INTEGER;
  payment_date TIMESTAMP WITH TIME ZONE;
  plan_name TEXT;
  amount_cents INTEGER;
BEGIN
  -- Iterar sobre todos os registros de plan_limits
  FOR plan_limit_record IN 
    SELECT 
      pl.user_id,
      pl.current_period_start,
      pl.current_period_end,
      pl.created_at,
      p.id as plan_id,
      p.name as plan_name,
      p.price_monthly
    FROM plan_limits pl
    LEFT JOIN plans p ON pl.plan_id = p.id
  LOOP
    BEGIN
      -- Verificar se já existe pagamento para este usuário
      SELECT COUNT(*) INTO existing_payments
      FROM stripe_payments 
      WHERE user_id = plan_limit_record.user_id;
      
      IF existing_payments > 0 THEN
        skipped_count := skipped_count + 1;
        CONTINUE;
      END IF;
      
      -- Preparar dados para migração
      payment_date := COALESCE(plan_limit_record.current_period_start, plan_limit_record.created_at);
      plan_name := COALESCE(plan_limit_record.plan_name, 'Plano Migrado');
      amount_cents := ROUND(COALESCE(plan_limit_record.price_monthly, 29.90) * 100);
      
      -- Registrar pagamento migrado
      PERFORM register_stripe_payment(
        p_user_id := plan_limit_record.user_id,
        p_stripe_payment_intent_id := 'migrated_' || plan_limit_record.user_id || '_' || EXTRACT(EPOCH FROM NOW()),
        p_amount_cents := amount_cents,
        p_status := 'succeeded',
        p_plan_name := plan_name,
        p_payment_date := payment_date,
        p_billing_period := 'monthly',
        p_plan_id := plan_limit_record.plan_id,
        p_stripe_metadata := jsonb_build_object(
          'migrated', true,
          'source', 'plan_limits',
          'original_created_at', plan_limit_record.created_at
        )
      );
      
      migrated_count := migrated_count + 1;
      
    EXCEPTION WHEN OTHERS THEN
      error_count := error_count + 1;
      -- Log do erro (opcional)
      RAISE NOTICE 'Erro ao migrar usuário %: %', plan_limit_record.user_id, SQLERRM;
    END;
  END LOOP;
  
  RETURN QUERY SELECT migrated_count, skipped_count, error_count;
END;
$ LANGUAGE plpgsql;

-- ============================================================================
-- 11. FUNÇÃO PARA SINCRONIZAR DADOS INCONSISTENTES
-- ============================================================================

CREATE OR REPLACE FUNCTION sync_plan_limits_with_stripe_payments()
RETURNS TABLE (
  synced_users INTEGER,
  errors INTEGER
) AS $
DECLARE
  synced_users INTEGER := 0;
  errors INTEGER := 0;
  user_record RECORD;
  last_payment RECORD;
BEGIN
  -- Buscar usuários que têm pagamentos no Stripe mas plan_limits desatualizado
  FOR user_record IN 
    SELECT DISTINCT user_id FROM stripe_payments WHERE status = 'succeeded'
  LOOP
    BEGIN
      -- Buscar último pagamento do usuário
      SELECT * INTO last_payment
      FROM stripe_payments
      WHERE user_id = user_record.user_id 
        AND status = 'succeeded'
      ORDER BY payment_date DESC
      LIMIT 1;
      
      IF last_payment IS NOT NULL THEN
        -- Atualizar plan_limits com dados do último pagamento
        UPDATE plan_limits
        SET 
          current_period_start = last_payment.period_start,
          current_period_end = last_payment.period_end,
          updated_at = NOW()
        WHERE user_id = user_record.user_id;
        
        synced_users := synced_users + 1;
      END IF;
      
    EXCEPTION WHEN OTHERS THEN
      errors := errors + 1;
      RAISE NOTICE 'Erro ao sincronizar usuário %: %', user_record.user_id, SQLERRM;
    END;
  END LOOP;
  
  RETURN QUERY SELECT synced_users, errors;
END;
$ LANGUAGE plpgsql;

-- ============================================================================
-- 12. CONCEDER PERMISSÕES
-- ============================================================================

-- Permissões na tabela
GRANT ALL ON stripe_payments TO service_role;
GRANT SELECT ON stripe_payments TO authenticated;

GRANT ALL ON stripe_webhook_logs TO service_role;

-- Permissões nas funções
GRANT EXECUTE ON FUNCTION calculate_next_billing_date(TIMESTAMP WITH TIME ZONE, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION calculate_next_billing_date(TIMESTAMP WITH TIME ZONE, TEXT) TO authenticated;

GRANT EXECUTE ON FUNCTION register_stripe_payment(UUID, TEXT, INTEGER, TEXT, TEXT, TIMESTAMP WITH TIME ZONE, TEXT, TEXT, TEXT, UUID, TEXT, TEXT, TEXT, JSONB) TO service_role;

GRANT EXECUTE ON FUNCTION get_last_stripe_payment(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION get_last_stripe_payment(UUID) TO authenticated;

GRANT EXECUTE ON FUNCTION get_user_payment_history(UUID, INTEGER, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION get_user_payment_history(UUID, INTEGER, INTEGER) TO authenticated;

GRANT EXECUTE ON FUNCTION migrate_plan_limits_to_stripe_payments() TO service_role;
GRANT EXECUTE ON FUNCTION sync_plan_limits_with_stripe_payments() TO service_role;

-- ============================================================================
-- 13. COMENTÁRIOS PARA DOCUMENTAÇÃO
-- ============================================================================

COMMENT ON TABLE stripe_payments IS 'Histórico completo de pagamentos processados via Stripe com cálculo preciso de ciclos de cobrança';
COMMENT ON TABLE stripe_webhook_logs IS 'Log de auditoria para webhooks do Stripe';

COMMENT ON COLUMN stripe_payments.payment_date IS 'Data em que o pagamento foi realizado com sucesso';
COMMENT ON COLUMN stripe_payments.period_start IS 'Início do período coberto por este pagamento';
COMMENT ON COLUMN stripe_payments.period_end IS 'Fim do período coberto por este pagamento';
COMMENT ON COLUMN stripe_payments.next_billing_date IS 'Data calculada para a próxima cobrança mantendo o mesmo dia do mês';
COMMENT ON COLUMN stripe_payments.billing_period IS 'Período de cobrança: monthly ou yearly';

COMMENT ON FUNCTION calculate_next_billing_date(TIMESTAMP WITH TIME ZONE, TEXT) IS 'Calcula próxima data de cobrança mantendo o mesmo dia do mês, lidando com casos edge como 31 de janeiro → 28 de fevereiro';
COMMENT ON FUNCTION register_stripe_payment IS 'Registra um pagamento do Stripe e atualiza automaticamente o ciclo de cobrança e plan_limits';
COMMENT ON FUNCTION get_last_stripe_payment(UUID) IS 'Obtém informações do último pagamento bem-sucedido de um usuário';
COMMENT ON FUNCTION get_user_payment_history IS 'Retorna histórico paginado de pagamentos de um usuário';

COMMIT;

-- ============================================================================
-- VERIFICAÇÃO FINAL
-- ============================================================================

-- Verificar se tudo foi criado corretamente
DO $
BEGIN
  RAISE NOTICE '✅ Setup do sistema de histórico de pagamentos do Stripe concluído!';
  RAISE NOTICE '';
  RAISE NOTICE '📋 Próximos passos:';
  RAISE NOTICE '1. Execute: SELECT * FROM migrate_plan_limits_to_stripe_payments(); -- Para migrar dados existentes';
  RAISE NOTICE '2. Configure o webhook do Stripe para: https://seu-projeto.supabase.co/functions/v1/stripe-webhook-payment-handler';
  RAISE NOTICE '3. Teste a função: SELECT calculate_next_billing_date(''2025-01-31T10:00:00Z'', ''monthly'');';
  RAISE NOTICE '';
  RAISE NOTICE '🔧 Funções disponíveis:';
  RAISE NOTICE '- calculate_next_billing_date() - Calcula próxima cobrança';
  RAISE NOTICE '- register_stripe_payment() - Registra pagamento via webhook';
  RAISE NOTICE '- get_last_stripe_payment() - Último pagamento do usuário';
  RAISE NOTICE '- get_user_payment_history() - Histórico de pagamentos';
  RAISE NOTICE '- migrate_plan_limits_to_stripe_payments() - Migração de dados';
  RAISE NOTICE '- sync_plan_limits_with_stripe_payments() - Sincronização';
END $;