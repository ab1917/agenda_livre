-- Tabela para logs de acesso bloqueado (auditoria)
CREATE TABLE IF NOT EXISTS payment_blocked_access_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    feature TEXT NOT NULL,
    attempted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_payment_blocked_access_logs_user_id ON payment_blocked_access_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_blocked_access_logs_feature ON payment_blocked_access_logs(feature);
CREATE INDEX IF NOT EXISTS idx_payment_blocked_access_logs_attempted_at ON payment_blocked_access_logs(attempted_at);

-- Tabela para templates de notificação de pagamento
CREATE TABLE IF NOT EXISTS payment_notification_templates (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    type TEXT NOT NULL CHECK (type IN ('email', 'sms', 'whatsapp')),
    trigger TEXT NOT NULL CHECK (trigger IN ('warning', 'overdue', 'blocked')),
    subject TEXT,
    content TEXT NOT NULL,
    variables TEXT[] DEFAULT '{}',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(type, trigger)
);

-- Índices para templates
CREATE INDEX IF NOT EXISTS idx_payment_notification_templates_type_trigger ON payment_notification_templates(type, trigger);
CREATE INDEX IF NOT EXISTS idx_payment_notification_templates_active ON payment_notification_templates(is_active);

-- Inserir templates padrão
INSERT INTO payment_notification_templates (type, trigger, subject, content, variables) VALUES
-- Templates de Email
('email', 'warning', 'Lembrete: Pagamento próximo do vencimento', 
 '<h2>Olá, {{user_name}}!</h2>
  <p>Seu pagamento venceu há {{days_overdue}} dia(s).</p>
  <p>Você tem até {{grace_period_end}} para efetuar o pagamento antes do bloqueio.</p>
  <p><a href="{{payment_url}}" style="background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Pagar Agora</a></p>',
 ARRAY['user_name', 'days_overdue', 'grace_period_end', 'payment_url']),

('email', 'overdue', 'URGENTE: Pagamento em atraso',
 '<h2>Atenção, {{user_name}}!</h2>
  <p>Seu pagamento está em atraso há {{days_overdue}} dias.</p>
  <p><strong>Bloqueio programado para: {{grace_period_end}}</strong></p>
  <p><a href="{{payment_url}}" style="background: #dc3545; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Regularizar Pagamento</a></p>',
 ARRAY['user_name', 'days_overdue', 'grace_period_end', 'payment_url']),

('email', 'blocked', 'Acesso bloqueado por atraso de pagamento',
 '<h2>{{user_name}}, seu acesso foi bloqueado</h2>
  <p>Devido ao atraso de {{days_overdue}} dias no pagamento, seu acesso foi temporariamente bloqueado.</p>
  <p><a href="{{payment_url}}" style="background: #28a745; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Reativar Acesso</a></p>',
 ARRAY['user_name', 'days_overdue', 'payment_url']),

-- Templates de SMS
('sms', 'warning', NULL,
 'AgendaLivre: Pagamento venceu há {{days_overdue}} dia(s). Regularize até {{grace_period_end}} para evitar bloqueio.',
 ARRAY['days_overdue', 'grace_period_end']),

('sms', 'overdue', NULL,
 'AgendaLivre URGENTE: {{days_overdue}} dias em atraso. Bloqueio em {{grace_period_end}}. Pague agora!',
 ARRAY['days_overdue', 'grace_period_end']),

('sms', 'blocked', NULL,
 'AgendaLivre: Acesso bloqueado após {{days_overdue}} dias de atraso. Regularize seu pagamento para reativar.',
 ARRAY['days_overdue'])

ON CONFLICT (type, trigger) DO UPDATE SET
    content = EXCLUDED.content,
    variables = EXCLUDED.variables,
    updated_at = NOW();

-- Tabela para logs de notificações enviadas
CREATE TABLE IF NOT EXISTS payment_notification_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('email', 'sms', 'whatsapp')),
    trigger TEXT NOT NULL CHECK (trigger IN ('warning', 'overdue', 'blocked')),
    status TEXT NOT NULL CHECK (status IN ('sent', 'failed', 'pending')) DEFAULT 'pending',
    sent_at TIMESTAMP WITH TIME ZONE,
    error_message TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para logs de notificação
CREATE INDEX IF NOT EXISTS idx_payment_notification_logs_user_id ON payment_notification_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_notification_logs_type_trigger ON payment_notification_logs(type, trigger);
CREATE INDEX IF NOT EXISTS idx_payment_notification_logs_status ON payment_notification_logs(status);
CREATE INDEX IF NOT EXISTS idx_payment_notification_logs_sent_at ON payment_notification_logs(sent_at);

-- Tabela para ciclos de cobrança (se não existir)
CREATE TABLE IF NOT EXISTS billing_cycles (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    cycle_start TIMESTAMP WITH TIME ZONE NOT NULL,
    cycle_end TIMESTAMP WITH TIME ZONE NOT NULL,
    billing_date TIMESTAMP WITH TIME ZONE NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('active', 'pending', 'overdue', 'cancelled', 'completed')) DEFAULT 'active',
    amount INTEGER NOT NULL DEFAULT 7990, -- em centavos
    currency TEXT NOT NULL DEFAULT 'BRL',
    plan_name TEXT NOT NULL DEFAULT 'Plano Básico',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para billing_cycles
CREATE INDEX IF NOT EXISTS idx_billing_cycles_user_id ON billing_cycles(user_id);
CREATE INDEX IF NOT EXISTS idx_billing_cycles_status ON billing_cycles(status);
CREATE INDEX IF NOT EXISTS idx_billing_cycles_billing_date ON billing_cycles(billing_date);
CREATE INDEX IF NOT EXISTS idx_billing_cycles_cycle_dates ON billing_cycles(cycle_start, cycle_end);

-- RLS (Row Level Security) para as tabelas
ALTER TABLE payment_blocked_access_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_notification_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_notification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE billing_cycles ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para payment_blocked_access_logs
CREATE POLICY "Users can view their own blocked access logs" ON payment_blocked_access_logs
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can insert blocked access logs" ON payment_blocked_access_logs
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Políticas RLS para payment_notification_templates (apenas leitura para usuários)
CREATE POLICY "Users can view notification templates" ON payment_notification_templates
    FOR SELECT USING (is_active = true);

-- Políticas RLS para payment_notification_logs
CREATE POLICY "Users can view their own notification logs" ON payment_notification_logs
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can insert notification logs" ON payment_notification_logs
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Políticas RLS para billing_cycles
CREATE POLICY "Users can view their own billing cycles" ON billing_cycles
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can manage billing cycles" ON billing_cycles
    FOR ALL USING (auth.uid() = user_id);

-- Função para verificar se usuário está bloqueado por atraso
CREATE OR REPLACE FUNCTION check_payment_overdue_status(p_user_id UUID)
RETURNS TABLE (
    is_overdue BOOLEAN,
    days_past_due INTEGER,
    is_blocked BOOLEAN,
    should_show_warning BOOLEAN,
    next_billing_date TIMESTAMP WITH TIME ZONE,
    grace_period_end TIMESTAMP WITH TIME ZONE,
    plan_name TEXT,
    amount INTEGER
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_subscription RECORD;
    v_plan_limits RECORD;
    v_billing_date TIMESTAMP WITH TIME ZONE;
    v_days_overdue INTEGER;
    v_grace_period_days INTEGER := 5;
    v_warning_threshold_days INTEGER := 1;
BEGIN
    -- Buscar assinatura ativa
    SELECT * INTO v_subscription
    FROM subscriptions 
    WHERE user_id = p_user_id AND status = 'active'
    ORDER BY created_at DESC
    LIMIT 1;
    
    -- Se não há assinatura ativa, não há atraso
    IF v_subscription IS NULL THEN
        RETURN QUERY SELECT 
            false, 0, false, false, 
            NULL::TIMESTAMP WITH TIME ZONE, 
            NULL::TIMESTAMP WITH TIME ZONE,
            'Plano Gratuito'::TEXT, 
            0::INTEGER;
        RETURN;
    END IF;
    
    -- Buscar plan_limits mais recente
    SELECT * INTO v_plan_limits
    FROM plan_limits 
    WHERE user_id = p_user_id
    ORDER BY created_at DESC
    LIMIT 1;
    
    -- Determinar data de cobrança
    v_billing_date := COALESCE(
        v_subscription.current_period_end,
        v_plan_limits.current_period_end
    );
    
    -- Se não há data de cobrança, não há atraso
    IF v_billing_date IS NULL THEN
        RETURN QUERY SELECT 
            false, 0, false, false, 
            NULL::TIMESTAMP WITH TIME ZONE, 
            NULL::TIMESTAMP WITH TIME ZONE,
            COALESCE(v_plan_limits.plan_name, v_subscription.plan_name, 'Plano Atual')::TEXT,
            COALESCE(v_subscription.amount, 7990)::INTEGER;
        RETURN;
    END IF;
    
    -- Calcular dias de atraso
    v_days_overdue := GREATEST(0, EXTRACT(DAY FROM (NOW() - v_billing_date))::INTEGER);
    
    -- Retornar status
    RETURN QUERY SELECT 
        (v_days_overdue > 0)::BOOLEAN as is_overdue,
        v_days_overdue as days_past_due,
        (v_days_overdue > v_grace_period_days)::BOOLEAN as is_blocked,
        (v_days_overdue >= v_warning_threshold_days)::BOOLEAN as should_show_warning,
        v_billing_date as next_billing_date,
        (v_billing_date + INTERVAL '1 day' * v_grace_period_days) as grace_period_end,
        COALESCE(v_plan_limits.plan_name, v_subscription.plan_name, 'Plano Atual')::TEXT as plan_name,
        COALESCE(v_subscription.amount, 7990)::INTEGER as amount;
END;
$$;

-- Função para verificar se uma funcionalidade está bloqueada
CREATE OR REPLACE FUNCTION is_feature_blocked(p_user_id UUID, p_feature TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_overdue_status RECORD;
    v_blocked_features TEXT[] := ARRAY['appointments', 'whatsapp', 'clients', 'services', 'premium_features'];
BEGIN
    -- Verificar status de atraso
    SELECT * INTO v_overdue_status
    FROM check_payment_overdue_status(p_user_id)
    LIMIT 1;
    
    -- Se não há dados ou não está bloqueado, permitir acesso
    IF v_overdue_status IS NULL OR NOT v_overdue_status.is_blocked THEN
        RETURN false;
    END IF;
    
    -- Verificar se a funcionalidade está na lista de bloqueadas
    RETURN p_feature = ANY(v_blocked_features);
END;
$$;

-- Comentários nas tabelas
COMMENT ON TABLE payment_blocked_access_logs IS 'Log de tentativas de acesso a funcionalidades bloqueadas por atraso de pagamento';
COMMENT ON TABLE payment_notification_templates IS 'Templates para notificações de pagamento (email, SMS, WhatsApp)';
COMMENT ON TABLE payment_notification_logs IS 'Log de notificações enviadas sobre pagamentos';
COMMENT ON TABLE billing_cycles IS 'Ciclos de cobrança dos usuários';

COMMENT ON FUNCTION check_payment_overdue_status(UUID) IS 'Verifica o status de atraso de pagamento de um usuário';
COMMENT ON FUNCTION is_feature_blocked(UUID, TEXT) IS 'Verifica se uma funcionalidade está bloqueada por atraso de pagamento';