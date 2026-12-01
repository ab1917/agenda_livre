-- Script para limpar e recriar a tabela stripe_payments
-- Execute este script se houver problemas com a criação da tabela

-- 1. Remover políticas existentes
DROP POLICY IF EXISTS "Users can view own payments" ON stripe_payments;
DROP POLICY IF EXISTS "Service role can manage all payments" ON stripe_payments;

-- 2. Remover triggers existentes
DROP TRIGGER IF EXISTS trigger_update_stripe_payments_updated_at ON stripe_payments;

-- 3. Remover funções existentes
DROP FUNCTION IF EXISTS update_stripe_payments_updated_at();
DROP FUNCTION IF EXISTS calculate_next_billing_date(TIMESTAMP WITH TIME ZONE, TEXT);
DROP FUNCTION IF EXISTS register_stripe_payment(UUID, TEXT, INTEGER, TEXT, TEXT, TIMESTAMP WITH TIME ZONE, TEXT, TEXT, TEXT, JSONB);
DROP FUNCTION IF EXISTS get_last_stripe_payment(UUID);

-- 4. Remover tabela se existir
DROP TABLE IF EXISTS stripe_payments;

-- 5. Recriar tabela
CREATE TABLE stripe_payments (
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

-- 6. Criar índices
CREATE INDEX idx_stripe_payments_user_id ON stripe_payments(user_id);
CREATE INDEX idx_stripe_payments_payment_date ON stripe_payments(payment_date);
CREATE INDEX idx_stripe_payments_stripe_payment_intent_id ON stripe_payments(stripe_payment_intent_id);
CREATE INDEX idx_stripe_payments_status ON stripe_payments(status);

-- 7. Habilitar RLS e criar políticas
ALTER TABLE stripe_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own payments" ON stripe_payments
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Service role can manage all payments" ON stripe_payments
  FOR ALL USING (auth.role() = 'service_role');

-- 8. Criar função para updated_at
CREATE OR REPLACE FUNCTION update_stripe_payments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 9. Criar trigger
CREATE TRIGGER trigger_update_stripe_payments_updated_at
  BEFORE UPDATE ON stripe_payments
  FOR EACH ROW
  EXECUTE FUNCTION update_stripe_payments_updated_at();

-- 10. Conceder permissões
GRANT ALL ON stripe_payments TO service_role;
GRANT SELECT ON stripe_payments TO authenticated;

-- Mensagem de sucesso
SELECT 'Tabela stripe_payments recriada com sucesso!' as message;