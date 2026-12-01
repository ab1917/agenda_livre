-- Criar tabela para registrar pagamentos do Stripe
-- Esta tabela será atualizada pelos webhooks do Stripe

CREATE TABLE IF NOT EXISTS stripe_payments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  stripe_payment_intent_id TEXT UNIQUE NOT NULL,
  stripe_subscription_id TEXT,
  stripe_customer_id TEXT,
  
  -- Dados do pagamento
  amount_cents INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'brl',
  status TEXT NOT NULL,
  
  -- Dados do plano
  plan_id UUID,
  plan_name TEXT,
  billing_period TEXT NOT NULL DEFAULT 'monthly',
  
  -- Datas importantes
  payment_date TIMESTAMP WITH TIME ZONE NOT NULL,
  period_start TIMESTAMP WITH TIME ZONE NOT NULL,
  period_end TIMESTAMP WITH TIME ZONE NOT NULL,
  next_billing_date TIMESTAMP WITH TIME ZONE,
  
  -- Metadados do Stripe
  stripe_metadata JSONB DEFAULT '{}'::jsonb,
  
  -- Controle
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_stripe_payments_user_id ON stripe_payments(user_id);
CREATE INDEX IF NOT EXISTS idx_stripe_payments_payment_date ON stripe_payments(payment_date);
CREATE INDEX IF NOT EXISTS idx_stripe_payments_stripe_payment_intent_id ON stripe_payments(stripe_payment_intent_id);
CREATE INDEX IF NOT EXISTS idx_stripe_payments_status ON stripe_payments(status);

-- Habilitar RLS
ALTER TABLE stripe_payments ENABLE ROW LEVEL SECURITY;

-- Remover políticas existentes se houver
DROP POLICY IF EXISTS "Users can view own payments" ON stripe_payments;
DROP POLICY IF EXISTS "Service role can manage all payments" ON stripe_payments;

-- Política para usuários autenticados
CREATE POLICY "Users can view own payments" ON stripe_payments
  FOR SELECT USING (auth.uid() = user_id);

-- Política para service_role
CREATE POLICY "Service role can manage all payments" ON stripe_payments
  FOR ALL USING (auth.role() = 'service_role');

-- Função para atualizar updated_at
CREATE OR REPLACE FUNCTION update_stripe_payments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para updated_at
CREATE TRIGGER trigger_update_stripe_payments_updated_at
  BEFORE UPDATE ON stripe_payments
  FOR EACH ROW
  EXECUTE FUNCTION update_stripe_payments_updated_at();

-- Conceder permissões básicas
GRANT ALL ON stripe_payments TO service_role;
GRANT SELECT ON stripe_payments TO authenticated;