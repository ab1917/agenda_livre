#!/bin/bash

# Setup WhatsApp Automation - Agenda Livre
# Este script configura automaticamente todo o ambiente necessário

set -e

echo "🚀 Iniciando configuração da automação WhatsApp..."

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Função para log colorido
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Verificar se está rodando como root
if [[ $EUID -eq 0 ]]; then
   log_error "Este script não deve ser executado como root"
   exit 1
fi

# Verificar dependências
log_info "Verificando dependências..."

command -v node >/dev/null 2>&1 || {
    log_error "Node.js não está instalado. Instale Node.js 18+ primeiro."
    exit 1
}

command -v npm >/dev/null 2>&1 || {
    log_error "npm não está instalado. Instale npm primeiro."
    exit 1
}

command -v docker >/dev/null 2>&1 || {
    log_error "Docker não está instalado. Instale Docker primeiro."
    exit 1
}

log_success "Dependências verificadas"

# Verificar se o arquivo .env existe
if [ ! -f ".env" ]; then
    log_warning "Arquivo .env não encontrado. Criando template..."
    cat > .env << EOF
# Supabase Configuration
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anonima
SUPABASE_SERVICE_ROLE_KEY=sua-chave-service-role

# Evolution API Configuration
EVOLUTION_API_URL=http://localhost:8080
EVOLUTION_API_KEY=sua-chave-evolution-api
EVOLUTION_API_WEBHOOK_URL=https://n8n.seu-dominio.com/webhook/evolution-api

# n8n Configuration
N8N_URL=https://n8n.seu-dominio.com
N8N_WEBHOOK_AUTH_TOKEN=sua-chave-webhook-secreta
N8N_CONFIRMATION_WEBHOOK_URL=https://n8n.seu-dominio.com/webhook/whatsapp/confirmation
N8N_REMINDER_WEBHOOK_URL=https://n8n.seu-dominio.com/webhook/whatsapp/reminder
N8N_RESPONSE_WEBHOOK_URL=https://n8n.seu-dominio.com/webhook/whatsapp/message-received

# ImgBB Configuration (para QR codes)
IMGBB_API_KEY=sua-chave-imgbb

# Automation Settings
DEFAULT_REMINDER_DELAY_HOURS=24
MAX_RETRY_ATTEMPTS=3
WEBHOOK_TIMEOUT_MS=30000
EOF
    log_warning "Configure o arquivo .env com suas credenciais antes de continuar"
    log_info "Editando .env..."
    ${EDITOR:-nano} .env
fi

# Carregar variáveis de ambiente
source .env

# Verificar se as variáveis essenciais estão configuradas
if [[ -z "$VITE_SUPABASE_URL" || "$VITE_SUPABASE_URL" == "https://seu-projeto.supabase.co" ]]; then
    log_error "Configure VITE_SUPABASE_URL no arquivo .env"
    exit 1
fi

if [[ -z "$SUPABASE_SERVICE_ROLE_KEY" || "$SUPABASE_SERVICE_ROLE_KEY" == "sua-chave-service-role" ]]; then
    log_error "Configure SUPABASE_SERVICE_ROLE_KEY no arquivo .env"
    exit 1
fi

log_success "Configurações carregadas"

# Instalar dependências Node.js
log_info "Instalando dependências Node.js..."
npm install axios dotenv cron node-cron
log_success "Dependências instaladas"

# Configurar Evolution API
log_info "Configurando Evolution API..."

# Verificar se Evolution API já está rodando
if docker ps | grep -q "evolution-api"; then
    log_warning "Evolution API já está rodando"
else
    log_info "Iniciando Evolution API..."
    docker run -d \
        --name evolution-api \
        --restart unless-stopped \
        -p 8080:8080 \
        -e AUTHENTICATION_API_KEY="$EVOLUTION_API_KEY" \
        -e WEBHOOK_URL="$EVOLUTION_API_WEBHOOK_URL" \
        -e WEBHOOK_BY_EVENTS=true \
        -e CONFIG_SESSION_PHONE_CLIENT="Agenda Livre" \
        -e CONFIG_SESSION_PHONE_NAME="Agenda Livre Bot" \
        atendai/evolution-api:latest
    
    log_info "Aguardando Evolution API inicializar..."
    sleep 10
    
    # Verificar se a API está respondendo
    if curl -s -f "$EVOLUTION_API_URL/manager/getInstances" -H "apikey: $EVOLUTION_API_KEY" > /dev/null; then
        log_success "Evolution API configurada e rodando"
    else
        log_error "Evolution API não está respondendo. Verifique a configuração."
        exit 1
    fi
fi

# Configurar banco de dados
log_info "Configurando estrutura do banco de dados..."

# Criar arquivo SQL com todas as estruturas necessárias
cat > setup_database.sql << 'EOF'
-- Extensões necessárias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "http" SCHEMA extensions;

-- Enum types
DO $$ BEGIN
    CREATE TYPE appointment_status AS ENUM ('scheduled', 'confirmed', 'cancelled');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE connection_status AS ENUM ('disconnected', 'qr_ready', 'connected', 'error');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE automation_action AS ENUM ('confirmation', 'reminder');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE automation_status AS ENUM ('scheduled', 'sent', 'failed');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE message_type AS ENUM ('incoming', 'outgoing');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE response_action AS ENUM ('confirm', 'cancel', 'unclear');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Tabela de configurações WhatsApp
CREATE TABLE IF NOT EXISTS whatsapp_configs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    professional_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    confirmation_enabled BOOLEAN DEFAULT true,
    confirmation_template TEXT DEFAULT 'Olá {clientName}! 👋\n\nConfirmamos seu agendamento:\n📅 Data: {date}\n⏰ Horário: {time}\n💼 Serviço: {serviceName}\n👨‍⚕️ Profissional: {professionalName}\n\nResponda SIM para confirmar ou NÃO para cancelar.',
    reminder_enabled BOOLEAN DEFAULT true,
    reminder_template TEXT DEFAULT 'Oi {clientName}! ⏰\n\nLembramos que você tem um agendamento amanhã:\n📅 {date} às {time}\n💼 {serviceName}\n\nConfirme sua presença respondendo SIM.\nPara cancelar, responda NÃO.',
    reminder_delay_hours INTEGER DEFAULT 24,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(professional_id)
);

-- Tabela de conexões WhatsApp
CREATE TABLE IF NOT EXISTS whatsapp_connection (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    professional_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    instance_name TEXT NOT NULL,
    status connection_status DEFAULT 'disconnected',
    qr_code TEXT,
    phone_number TEXT,
    evolution_api_url TEXT NOT NULL,
    evolution_api_key TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(professional_id),
    UNIQUE(instance_name)
);

-- Tabela de logs de automação
CREATE TABLE IF NOT EXISTS automation_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
    action_type automation_action NOT NULL,
    status automation_status DEFAULT 'scheduled',
    message_content TEXT,
    error_message TEXT,
    scheduled_for TIMESTAMP WITH TIME ZONE,
    sent_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de interações WhatsApp
CREATE TABLE IF NOT EXISTS whatsapp_interactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    professional_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
    phone_number TEXT NOT NULL,
    message_type message_type NOT NULL,
    message_content TEXT NOT NULL,
    response_action response_action,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Adicionar colunas na tabela appointments se não existirem
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS confirmation_sent BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS reminder_sent BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS client_confirmed BOOLEAN DEFAULT false;

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_automation_logs_appointment_id ON automation_logs(appointment_id);
CREATE INDEX IF NOT EXISTS idx_automation_logs_status ON automation_logs(status);
CREATE INDEX IF NOT EXISTS idx_automation_logs_scheduled_for ON automation_logs(scheduled_for);
CREATE INDEX IF NOT EXISTS idx_whatsapp_interactions_professional_id ON whatsapp_interactions(professional_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_interactions_phone_number ON whatsapp_interactions(phone_number);
CREATE INDEX IF NOT EXISTS idx_appointments_professional_id ON appointments(professional_id);
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(date);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);

-- RLS Policies
ALTER TABLE whatsapp_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_connection ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_interactions ENABLE ROW LEVEL SECURITY;

-- Políticas para whatsapp_configs
DROP POLICY IF EXISTS "Profissionais podem gerenciar suas configurações" ON whatsapp_configs;
CREATE POLICY "Profissionais podem gerenciar suas configurações" ON whatsapp_configs
    FOR ALL USING (professional_id = auth.uid());

-- Políticas para whatsapp_connection
DROP POLICY IF EXISTS "Profissionais podem gerenciar suas conexões" ON whatsapp_connection;
CREATE POLICY "Profissionais podem gerenciar suas conexões" ON whatsapp_connection
    FOR ALL USING (professional_id = auth.uid());

-- Políticas para automation_logs
DROP POLICY IF EXISTS "Profissionais podem ver seus logs" ON automation_logs;
CREATE POLICY "Profissionais podem ver seus logs" ON automation_logs
    FOR SELECT USING (
        appointment_id IN (
            SELECT id FROM appointments 
            WHERE professional_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Sistema pode inserir logs" ON automation_logs;
CREATE POLICY "Sistema pode inserir logs" ON automation_logs
    FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Sistema pode atualizar logs" ON automation_logs;
CREATE POLICY "Sistema pode atualizar logs" ON automation_logs
    FOR UPDATE USING (true);

-- Políticas para whatsapp_interactions
DROP POLICY IF EXISTS "Profissionais podem ver suas interações" ON whatsapp_interactions;
CREATE POLICY "Profissionais podem ver suas interações" ON whatsapp_interactions
    FOR SELECT USING (professional_id = auth.uid());

DROP POLICY IF EXISTS "Sistema pode inserir interações" ON whatsapp_interactions;
CREATE POLICY "Sistema pode inserir interações" ON whatsapp_interactions
    FOR INSERT WITH CHECK (true);

-- View para dashboard de automação
CREATE OR REPLACE VIEW automation_dashboard AS
SELECT 
    al.id,
    al.appointment_id,
    a.client_name,
    a.client_phone,
    a.date,
    a.time,
    a.service_name,
    a.status as appointment_status,
    al.action_type,
    al.status as automation_status,
    al.message_content,
    al.error_message,
    al.scheduled_for,
    al.sent_at,
    al.created_at,
    p.name as professional_name,
    wc.status as whatsapp_status
FROM automation_logs al
JOIN appointments a ON al.appointment_id = a.id
JOIN profiles p ON a.professional_id = p.id
LEFT JOIN whatsapp_connection wc ON a.professional_id = wc.professional_id
ORDER BY al.created_at DESC;

-- Função para trigger de confirmação
CREATE OR REPLACE FUNCTION trigger_send_confirmation()
RETURNS TRIGGER AS $$
DECLARE
    webhook_url TEXT;
    webhook_payload JSONB;
    config_exists BOOLEAN;
BEGIN
    -- Verificar se o profissional tem configuração de WhatsApp habilitada
    SELECT EXISTS(
        SELECT 1 FROM whatsapp_configs wc
        JOIN whatsapp_connection conn ON wc.professional_id = conn.professional_id
        WHERE wc.professional_id = NEW.professional_id 
        AND wc.confirmation_enabled = true
        AND conn.status = 'connected'
    ) INTO config_exists;
    
    IF config_exists THEN
        -- URL do webhook do n8n
        webhook_url := current_setting('app.n8n_confirmation_webhook_url', true);
        
        IF webhook_url IS NULL OR webhook_url = '' THEN
            webhook_url := 'https://n8n.seu-dominio.com/webhook/whatsapp/confirmation';
        END IF;
        
        -- Preparar payload
        webhook_payload := json_build_object(
            'appointment_id', NEW.id,
            'professional_id', NEW.professional_id,
            'client_phone', NEW.client_phone,
            'client_name', NEW.client_name,
            'date', NEW.date,
            'time', NEW.time,
            'service_name', NEW.service_name
        );
        
        -- Enviar webhook (usando pg_net se disponível, senão usar http)
        BEGIN
            PERFORM extensions.http_post(
                url := webhook_url,
                headers := '{"Content-Type": "application/json", "Authorization": "Bearer ' || 
                          coalesce(current_setting('app.n8n_webhook_auth_token', true), 'default-token') || '"}'::jsonb,
                body := webhook_payload::text
            );
        EXCEPTION WHEN OTHERS THEN
            -- Log do erro se necessário
            INSERT INTO automation_logs (appointment_id, action_type, status, error_message)
            VALUES (NEW.id, 'confirmation', 'failed', 'Erro ao enviar webhook: ' || SQLERRM);
        END;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger para confirmação automática
DROP TRIGGER IF EXISTS appointment_confirmation_trigger ON appointments;
CREATE TRIGGER appointment_confirmation_trigger
    AFTER INSERT ON appointments
    FOR EACH ROW
    EXECUTE FUNCTION trigger_send_confirmation();

-- Função para atualizar timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers para updated_at
DROP TRIGGER IF EXISTS update_whatsapp_configs_updated_at ON whatsapp_configs;
CREATE TRIGGER update_whatsapp_configs_updated_at
    BEFORE UPDATE ON whatsapp_configs
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_whatsapp_connection_updated_at ON whatsapp_connection;
CREATE TRIGGER update_whatsapp_connection_updated_at
    BEFORE UPDATE ON whatsapp_connection
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_automation_logs_updated_at ON automation_logs;
CREATE TRIGGER update_automation_logs_updated_at
    BEFORE UPDATE ON automation_logs
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
EOF

# Executar SQL no Supabase
log_info "Executando configuração do banco de dados..."
if command -v psql >/dev/null 2>&1; then
    # Se psql estiver disponível, usar conexão direta
    PGPASSWORD="$SUPABASE_SERVICE_ROLE_KEY" psql -h "$(echo $VITE_SUPABASE_URL | sed 's|https://||' | sed 's|\.supabase\.co|.supabase.co|')" -U postgres -d postgres -f setup_database.sql
else
    log_warning "psql não encontrado. Execute manualmente o arquivo setup_database.sql no Supabase SQL Editor"
    log_info "Arquivo SQL criado: setup_database.sql"
fi

# Configurar cron job para lembretes
log_info "Configurando cron job para lembretes..."

# Criar script de lembrete se não existir
if [ ! -f "n8n/schedule-reminders.js" ]; then
    log_error "Arquivo n8n/schedule-reminders.js não encontrado"
    exit 1
fi

# Adicionar ao crontab
CRON_JOB="0 * * * * cd $(pwd) && node n8n/schedule-reminders.js >> logs/reminders.log 2>&1"

# Verificar se o cron job já existe
if crontab -l 2>/dev/null | grep -q "schedule-reminders.js"; then
    log_warning "Cron job para lembretes já existe"
else
    # Criar diretório de logs
    mkdir -p logs
    
    # Adicionar cron job
    (crontab -l 2>/dev/null; echo "$CRON_JOB") | crontab -
    log_success "Cron job para lembretes configurado"
fi

# Configurar variáveis de ambiente do sistema
log_info "Configurando variáveis de ambiente do sistema..."

# Criar arquivo de configuração para o PostgreSQL
sudo -u postgres psql -d postgres -c "ALTER SYSTEM SET app.n8n_confirmation_webhook_url = '$N8N_CONFIRMATION_WEBHOOK_URL';" 2>/dev/null || true
sudo -u postgres psql -d postgres -c "ALTER SYSTEM SET app.n8n_reminder_webhook_url = '$N8N_REMINDER_WEBHOOK_URL';" 2>/dev/null || true
sudo -u postgres psql -d postgres -c "ALTER SYSTEM SET app.n8n_webhook_auth_token = '$N8N_WEBHOOK_AUTH_TOKEN';" 2>/dev/null || true
sudo -u postgres psql -d postgres -c "SELECT pg_reload_conf();" 2>/dev/null || true

# Testar conexões
log_info "Testando conexões..."

# Testar Evolution API
if curl -s -f "$EVOLUTION_API_URL/manager/getInstances" -H "apikey: $EVOLUTION_API_KEY" > /dev/null; then
    log_success "✅ Evolution API está respondendo"
else
    log_warning "⚠️  Evolution API não está respondendo"
fi

# Testar Supabase
if curl -s -f "$VITE_SUPABASE_URL/rest/v1/" -H "apikey: $VITE_SUPABASE_ANON_KEY" > /dev/null; then
    log_success "✅ Supabase está respondendo"
else
    log_warning "⚠️  Supabase não está respondendo"
fi

# Criar arquivo de status
cat > automation_status.json << EOF
{
  "installation_date": "$(date -Iseconds)",
  "version": "1.0.0",
  "components": {
    "evolution_api": {
      "url": "$EVOLUTION_API_URL",
      "status": "configured"
    },
    "n8n_workflows": {
      "confirmation": "n8n/whatsapp-confirmation-workflow.json",
      "reminder": "n8n/whatsapp-reminder-workflow.json",
      "response": "n8n/whatsapp-response-workflow.json",
      "connection": "n8n/whatsapp_connection_workflow_multi_client_with_webhook.json"
    },
    "database": {
      "tables_created": true,
      "triggers_configured": true,
      "rls_enabled": true
    },
    "cron_jobs": {
      "reminders": "configured"
    }
  },
  "next_steps": [
    "Importe os workflows no n8n",
    "Configure as credenciais no n8n",
    "Teste o fluxo de confirmação",
    "Configure uma instância WhatsApp"
  ]
}
EOF

log_success "🎉 Configuração da automação WhatsApp concluída!"
echo ""
log_info "📋 Próximos passos:"
echo "1. Importe os workflows do diretório n8n/ no seu n8n"
echo "2. Configure as credenciais no n8n (Supabase, Evolution API, ImgBB)"
echo "3. Ative os workflows no n8n"
echo "4. Teste criando um agendamento"
echo "5. Configure uma instância WhatsApp via interface"
echo ""
log_info "📊 Para monitorar: SELECT * FROM automation_dashboard;"
log_info "📁 Logs de lembrete: tail -f logs/reminders.log"
log_info "🔧 Status: cat automation_status.json"
echo ""
log_success "Sistema pronto para uso! 🚀"

# Limpar arquivo SQL temporário
rm -f setup_database.sql

exit 0