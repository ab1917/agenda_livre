-- Tabela para templates de notificação
CREATE TABLE IF NOT EXISTS payment_notification_templates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('email', 'sms', 'whatsapp')),
  trigger TEXT NOT NULL CHECK (trigger IN ('warning', 'overdue', 'blocked')),
  subject TEXT,
  content TEXT NOT NULL,
  variables JSONB DEFAULT '[]'::jsonb,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(type, trigger)
);

-- Tabela para logs de notificações enviadas
CREATE TABLE IF NOT EXISTS payment_notification_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('email', 'sms', 'whatsapp')),
  trigger TEXT NOT NULL CHECK (trigger IN ('warning', 'overdue', 'blocked')),
  status TEXT NOT NULL CHECK (status IN ('sent', 'failed', 'pending')),
  sent_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  INDEX idx_payment_notification_logs_user_id ON payment_notification_logs(user_id),
  INDEX idx_payment_notification_logs_trigger ON payment_notification_logs(trigger),
  INDEX idx_payment_notification_logs_sent_at ON payment_notification_logs(sent_at)
);

-- Inserir templates padrão
INSERT INTO payment_notification_templates (type, trigger, subject, content, variables) VALUES
-- Templates de Email
('email', 'warning', 'Lembrete: Pagamento próximo do vencimento', 
 '<h2>Olá, {{user_name}}!</h2>
  <p>Seu pagamento venceu há {{days_overdue}} dia(s).</p>
  <p>Você tem até <strong>{{grace_period_end}}</strong> para efetuar o pagamento antes do bloqueio.</p>
  <div style="margin: 20px 0;">
    <a href="{{payment_url}}" style="background: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">Pagar Agora</a>
  </div>
  <p><small>AgendaLivre - Sistema de Gestão</small></p>', 
 '["user_name", "days_overdue", "grace_period_end", "payment_url"]'::jsonb),

('email', 'overdue', 'URGENTE: Pagamento em atraso', 
 '<h2 style="color: #dc3545;">Atenção, {{user_name}}!</h2>
  <p>Seu pagamento está em atraso há <strong>{{days_overdue}} dias</strong>.</p>
  <p style="background: #fff3cd; padding: 10px; border-left: 4px solid #ffc107;">
    <strong>⚠️ Bloqueio programado para: {{grace_period_end}}</strong>
  </p>
  <div style="margin: 20px 0;">
    <a href="{{payment_url}}" style="background: #dc3545; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">Regularizar Pagamento</a>
  </div>
  <p><small>AgendaLivre - Sistema de Gestão</small></p>', 
 '["user_name", "days_overdue", "grace_period_end", "payment_url"]'::jsonb),

('email', 'blocked', 'Acesso bloqueado por atraso de pagamento', 
 '<h2 style="color: #dc3545;">{{user_name}}, seu acesso foi bloqueado</h2>
  <p>Devido ao atraso de <strong>{{days_overdue}} dias</strong> no pagamento, seu acesso foi temporariamente bloqueado.</p>
  <p style="background: #f8d7da; padding: 10px; border-left: 4px solid #dc3545;">
    🔒 Suas funcionalidades principais estão indisponíveis até a regularização do pagamento.
  </p>
  <div style="margin: 20px 0;">
    <a href="{{payment_url}}" style="background: #28a745; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">Reativar Acesso</a>
  </div>
  <p><small>AgendaLivre - Sistema de Gestão</small></p>', 
 '["user_name", "days_overdue", "payment_url"]'::jsonb),

-- Templates de SMS
('sms', 'warning', NULL, 
 'AgendaLivre: Pagamento venceu há {{days_overdue}} dia(s). Regularize até {{grace_period_end}} para evitar bloqueio. Link: {{payment_url}}', 
 '["days_overdue", "grace_period_end", "payment_url"]'::jsonb),

('sms', 'overdue', NULL, 
 'AgendaLivre URGENTE: {{days_overdue}} dias em atraso. Bloqueio em {{grace_period_end}}. Pague agora: {{payment_url}}', 
 '["days_overdue", "grace_period_end", "payment_url"]'::jsonb),

('sms', 'blocked', NULL, 
 'AgendaLivre: Acesso bloqueado após {{days_overdue}} dias de atraso. Regularize seu pagamento para reativar: {{payment_url}}', 
 '["days_overdue", "payment_url"]'::jsonb);

-- Habilitar RLS
ALTER TABLE payment_notification_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_notification_logs ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para templates (apenas leitura para usuários autenticados)
CREATE POLICY "Templates são visíveis para usuários autenticados" ON payment_notification_templates
  FOR SELECT TO authenticated USING (true);

-- Políticas RLS para logs (usuários só veem seus próprios logs)
CREATE POLICY "Usuários veem apenas seus próprios logs" ON payment_notification_logs
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Sistema pode inserir logs" ON payment_notification_logs
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Função para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger para atualizar updated_at nos templates
CREATE TRIGGER update_payment_notification_templates_updated_at 
  BEFORE UPDATE ON payment_notification_templates 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Comentários para documentação
COMMENT ON TABLE payment_notification_templates IS 'Templates para notificações de pagamento em atraso';
COMMENT ON TABLE payment_notification_logs IS 'Log de notificações enviadas aos usuários';

COMMENT ON COLUMN payment_notification_templates.type IS 'Tipo de notificação: email, sms, whatsapp';
COMMENT ON COLUMN payment_notification_templates.trigger IS 'Gatilho: warning (aviso), overdue (atraso), blocked (bloqueado)';
COMMENT ON COLUMN payment_notification_templates.variables IS 'Variáveis disponíveis no template (JSON array)';

COMMENT ON COLUMN payment_notification_logs.status IS 'Status do envio: sent (enviado), failed (falhou), pending (pendente)';
COMMENT ON COLUMN payment_notification_logs.metadata IS 'Metadados adicionais do envio (JSON)';

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_payment_notification_logs_user_trigger 
  ON payment_notification_logs(user_id, trigger);

CREATE INDEX IF NOT EXISTS idx_payment_notification_logs_status_sent_at 
  ON payment_notification_logs(status, sent_at);

-- Função para limpar logs antigos (manter apenas últimos 90 dias)
CREATE OR REPLACE FUNCTION cleanup_old_notification_logs()
RETURNS void AS $$
BEGIN
  DELETE FROM payment_notification_logs 
  WHERE created_at < NOW() - INTERVAL '90 days';
END;
$$ LANGUAGE plpgsql;

-- Agendar limpeza automática (executar diariamente)
-- Nota: Isso requer extensão pg_cron, se disponível
-- SELECT cron.schedule('cleanup-notification-logs', '0 2 * * *', 'SELECT cleanup_old_notification_logs();');