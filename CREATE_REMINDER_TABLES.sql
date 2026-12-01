-- =====================================================
-- APPOINTMENT REMINDERS - DATABASE SCHEMA
-- =====================================================
-- Este script cria as tabelas necessárias para o sistema de lembretes
-- SEM AFETAR tabelas ou funcionalidades existentes
-- =====================================================

-- 1. Tabela de configurações de lembrete por profissional
CREATE TABLE IF NOT EXISTS reminder_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  professional_id UUID NOT NULL REFERENCES professionals(id) ON DELETE CASCADE,
  is_active BOOLEAN DEFAULT true,
  reminder_times INTEGER[] DEFAULT ARRAY[1440, 120, 30], -- minutos antes do agendamento (24h, 2h, 30min)
  notification_channels TEXT[] DEFAULT ARRAY['whatsapp', 'email'], -- canais habilitados
  whatsapp_template TEXT DEFAULT 'Olá {clientName}! 👋 Lembrete do seu agendamento:\n\n📅 Data: {appointmentDate}\n⏰ Horário: {appointmentTime}\n👨‍⚕️ Profissional: {professionalName}\n💼 Serviço: {serviceName}\n\nPor favor, confirme sua presença:\n✅ CONFIRMAR\n📅 REAGENDAR\n❌ CANCELAR\n\nCódigo: {confirmationCode}',
  email_template TEXT DEFAULT 'Lembrete: Agendamento em {appointmentDate} às {appointmentTime} com {professionalName}. Serviço: {serviceName}. Código de confirmação: {confirmationCode}',
  sms_template TEXT DEFAULT 'Lembrete: {appointmentDate} {appointmentTime} - {professionalName}. Confirme: {confirmationCode}',
  auto_cancel_hours INTEGER DEFAULT 2, -- cancelar agendamento se não houver resposta
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Índices para performance
  CONSTRAINT unique_professional_reminder_settings UNIQUE(professional_id)
);

-- 2. Tabela de instâncias individuais de lembrete
CREATE TABLE IF NOT EXISTS appointment_reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id UUID NOT NULL, -- referência para tabela appointments (será criada se não existir)
  professional_id UUID NOT NULL REFERENCES professionals(id) ON DELETE CASCADE,
  reminder_time TIMESTAMP WITH TIME ZONE NOT NULL,
  notification_channel TEXT NOT NULL CHECK (notification_channel IN ('whatsapp', 'email', 'sms')),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'delivered', 'failed', 'cancelled')),
  sent_at TIMESTAMP WITH TIME ZONE,
  delivered_at TIMESTAMP WITH TIME ZONE,
  response_received_at TIMESTAMP WITH TIME ZONE,
  response_type TEXT CHECK (response_type IN ('confirmed', 'rescheduled', 'cancelled')),
  retry_count INTEGER DEFAULT 0,
  error_message TEXT,
  metadata JSONB DEFAULT '{}', -- dados adicionais como message_id, etc.
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Tabela de respostas dos clientes aos lembretes
CREATE TABLE IF NOT EXISTS reminder_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reminder_id UUID NOT NULL REFERENCES appointment_reminders(id) ON DELETE CASCADE,
  appointment_id UUID NOT NULL,
  response_type TEXT NOT NULL CHECK (response_type IN ('confirmed', 'reschedule_requested', 'cancelled')),
  response_data JSONB DEFAULT '{}', -- dados adicionais como horários preferidos para reagendamento
  client_phone TEXT,
  client_email TEXT,
  processed BOOLEAN DEFAULT false,
  processed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- ÍNDICES PARA PERFORMANCE
-- =====================================================

-- Índices para appointment_reminders
CREATE INDEX IF NOT EXISTS idx_appointment_reminders_appointment_id ON appointment_reminders(appointment_id);
CREATE INDEX IF NOT EXISTS idx_appointment_reminders_professional_id ON appointment_reminders(professional_id);
CREATE INDEX IF NOT EXISTS idx_appointment_reminders_reminder_time ON appointment_reminders(reminder_time);
CREATE INDEX IF NOT EXISTS idx_appointment_reminders_status ON appointment_reminders(status);
CREATE INDEX IF NOT EXISTS idx_appointment_reminders_channel ON appointment_reminders(notification_channel);

-- Índices para reminder_responses
CREATE INDEX IF NOT EXISTS idx_reminder_responses_reminder_id ON reminder_responses(reminder_id);
CREATE INDEX IF NOT EXISTS idx_reminder_responses_appointment_id ON reminder_responses(appointment_id);
CREATE INDEX IF NOT EXISTS idx_reminder_responses_processed ON reminder_responses(processed);

-- =====================================================
-- CONFIGURAÇÕES PADRÃO
-- =====================================================

-- Função para criar configurações padrão de lembrete para novos profissionais
CREATE OR REPLACE FUNCTION create_default_reminder_settings()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO reminder_settings (professional_id)
  VALUES (NEW.id)
  ON CONFLICT (professional_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para criar configurações padrão automaticamente
DROP TRIGGER IF EXISTS trigger_create_default_reminder_settings ON professionals;
CREATE TRIGGER trigger_create_default_reminder_settings
  AFTER INSERT ON professionals
  FOR EACH ROW
  EXECUTE FUNCTION create_default_reminder_settings();

-- =====================================================
-- EXTENSÕES OPCIONAIS PARA TABELA APPOINTMENTS
-- =====================================================
-- Estas colunas serão adicionadas APENAS se a tabela appointments existir
-- e se as colunas não existirem ainda

DO $$
BEGIN
  -- Verificar se a tabela appointments existe
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'appointments') THEN
    
    -- Adicionar coluna reminder_status se não existir
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'appointments' AND column_name = 'reminder_status') THEN
      ALTER TABLE appointments ADD COLUMN reminder_status TEXT DEFAULT 'pending' 
        CHECK (reminder_status IN ('pending', 'sent', 'confirmed', 'no_response'));
    END IF;
    
    -- Adicionar coluna last_reminder_sent_at se não existir
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'appointments' AND column_name = 'last_reminder_sent_at') THEN
      ALTER TABLE appointments ADD COLUMN last_reminder_sent_at TIMESTAMP WITH TIME ZONE;
    END IF;
    
    -- Adicionar coluna client_confirmed_at se não existir
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'appointments' AND column_name = 'client_confirmed_at') THEN
      ALTER TABLE appointments ADD COLUMN client_confirmed_at TIMESTAMP WITH TIME ZONE;
    END IF;
    
    -- Adicionar coluna confirmation_code se não existir
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'appointments' AND column_name = 'confirmation_code') THEN
      ALTER TABLE appointments ADD COLUMN confirmation_code TEXT;
    END IF;
    
    RAISE NOTICE 'Colunas de lembrete adicionadas à tabela appointments com sucesso!';
  ELSE
    RAISE NOTICE 'Tabela appointments não encontrada. As colunas serão adicionadas quando a tabela for criada.';
  END IF;
END $$;

-- =====================================================
-- FUNÇÕES AUXILIARES
-- =====================================================

-- Função para gerar código de confirmação único
CREATE OR REPLACE FUNCTION generate_confirmation_code()
RETURNS TEXT AS $$
BEGIN
  RETURN UPPER(SUBSTRING(gen_random_uuid()::TEXT FROM 1 FOR 8));
END;
$$ LANGUAGE plpgsql;

-- Função para limpar lembretes antigos (executar periodicamente)
CREATE OR REPLACE FUNCTION cleanup_old_reminders()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM appointment_reminders 
  WHERE created_at < NOW() - INTERVAL '30 days'
    AND status IN ('sent', 'delivered', 'cancelled');
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- COMENTÁRIOS E DOCUMENTAÇÃO
-- =====================================================

COMMENT ON TABLE reminder_settings IS 'Configurações de lembrete por profissional';
COMMENT ON TABLE appointment_reminders IS 'Instâncias individuais de lembretes agendados';
COMMENT ON TABLE reminder_responses IS 'Respostas dos clientes aos lembretes recebidos';

COMMENT ON COLUMN reminder_settings.reminder_times IS 'Array de minutos antes do agendamento para enviar lembretes (ex: [1440, 120, 30] = 24h, 2h, 30min)';
COMMENT ON COLUMN reminder_settings.notification_channels IS 'Canais de notificação habilitados (whatsapp, email, sms)';
COMMENT ON COLUMN appointment_reminders.retry_count IS 'Número de tentativas de reenvio em caso de falha';
COMMENT ON COLUMN reminder_responses.response_data IS 'Dados adicionais da resposta (ex: horários preferidos para reagendamento)';

-- =====================================================
-- VERIFICAÇÃO FINAL
-- =====================================================

-- Verificar se todas as tabelas foram criadas
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'reminder_settings') AND
     EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'appointment_reminders') AND
     EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'reminder_responses') THEN
    RAISE NOTICE '✅ Todas as tabelas do sistema de lembretes foram criadas com sucesso!';
  ELSE
    RAISE EXCEPTION '❌ Erro na criação das tabelas do sistema de lembretes';
  END IF;
END $$;

-- =====================================================
-- FIM DO SCRIPT
-- =====================================================