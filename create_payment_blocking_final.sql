-- Sistema de Bloqueio por Atraso de Pagamento - VERSÃO FINAL
-- Execute este SQL no Supabase Dashboard > SQL Editor

-- Tabela para logs de acesso bloqueado
CREATE TABLE IF NOT EXISTS payment_blocked_access_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  feature_name TEXT NOT NULL,
  blocked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  days_overdue INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela para templates de notificação
CREATE TABLE IF NOT EXISTS payment_notification_templates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  template_type TEXT NOT NULL,
  days_overdue INTEGER NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela para logs de notificações enviadas
CREATE TABLE IF NOT EXISTS payment_notification_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  template_id UUID REFERENCES payment_notification_templates(id),
  notification_type TEXT NOT NULL,
  days_overdue INTEGER NOT NULL,
  sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  status TEXT DEFAULT 'sent',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela para ciclos de cobrança
CREATE TABLE IF NOT EXISTS billing_cycles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  subscription_id UUID REFERENCES subscriptions(id) ON DELETE CASCADE,
  cycle_start TIMESTAMP WITH TIME ZONE NOT NULL,
  cycle_end TIMESTAMP WITH TIME ZONE NOT NULL,
  status TEXT DEFAULT 'active',
  days_overdue INTEGER DEFAULT 0,
  grace_period_days INTEGER DEFAULT 5,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_payment_blocked_access_logs_user_id ON payment_blocked_access_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_blocked_access_logs_blocked_at ON payment_blocked_access_logs(blocked_at);
CREATE INDEX IF NOT EXISTS idx_payment_notification_logs_user_id ON payment_notification_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_notification_logs_sent_at ON payment_notification_logs(sent_at);
CREATE INDEX IF NOT EXISTS idx_billing_cycles_user_id ON billing_cycles(user_id);
CREATE INDEX IF NOT EXISTS idx_billing_cycles_status ON billing_cycles(status);

-- Constraint única para templates (verificar se já existe antes de criar)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'unique_template_type_days_overdue'
    ) THEN
        ALTER TABLE payment_notification_templates 
        ADD CONSTRAINT unique_template_type_days_overdue 
        UNIQUE (template_type, days_overdue);
    END IF;
END $$;

-- RLS Policies
ALTER TABLE payment_blocked_access_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_notification_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_notification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE billing_cycles ENABLE ROW LEVEL SECURITY;

-- Políticas para payment_blocked_access_logs
DROP POLICY IF EXISTS "Users can view their own blocked access logs" ON payment_blocked_access_logs;
CREATE POLICY "Users can view their own blocked access logs" ON payment_blocked_access_logs
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "System can insert blocked access logs" ON payment_blocked_access_logs;
CREATE POLICY "System can insert blocked access logs" ON payment_blocked_access_logs
  FOR INSERT WITH CHECK (true);

-- Políticas para payment_notification_templates
DROP POLICY IF EXISTS "Anyone can view notification templates" ON payment_notification_templates;
CREATE POLICY "Anyone can view notification templates" ON payment_notification_templates
  FOR SELECT USING (true);

-- Políticas para payment_notification_logs
DROP POLICY IF EXISTS "Users can view their own notification logs" ON payment_notification_logs;
CREATE POLICY "Users can view their own notification logs" ON payment_notification_logs
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "System can insert notification logs" ON payment_notification_logs;
CREATE POLICY "System can insert notification logs" ON payment_notification_logs
  FOR INSERT WITH CHECK (true);

-- Políticas para billing_cycles
DROP POLICY IF EXISTS "Users can view their own billing cycles" ON billing_cycles;
CREATE POLICY "Users can view their own billing cycles" ON billing_cycles
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "System can manage billing cycles" ON billing_cycles;
CREATE POLICY "System can manage billing cycles" ON billing_cycles
  FOR ALL USING (true);

-- Inserir templates padrão (sem ON CONFLICT para evitar erros)
DELETE FROM payment_notification_templates WHERE template_type IN ('warning', 'urgent', 'blocked');

INSERT INTO payment_notification_templates (template_type, days_overdue, subject, message) VALUES
('warning', 1, 'Aviso: Pagamento em atraso', 'Seu pagamento está em atraso há {days} dia(s). Por favor, regularize sua situação.'),
('urgent', 3, 'URGENTE: Pagamento em atraso', 'Seu pagamento está em atraso há {days} dias. Regularize em até 2 dias para evitar bloqueio.'),
('blocked', 5, 'Conta bloqueada por atraso no pagamento', 'Sua conta foi bloqueada devido ao atraso de {days} dias no pagamento. Regularize para reativar.');

-- Verificar se as tabelas foram criadas
SELECT 'payment_blocked_access_logs' as tabela, count(*) as registros FROM payment_blocked_access_logs
UNION ALL
SELECT 'payment_notification_templates' as tabela, count(*) as registros FROM payment_notification_templates
UNION ALL
SELECT 'payment_notification_logs' as tabela, count(*) as registros FROM payment_notification_logs
UNION ALL
SELECT 'billing_cycles' as tabela, count(*) as registros FROM billing_cycles;