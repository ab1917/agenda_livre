# Guia de Implementação - Automação WhatsApp Agenda Livre

## Visão Geral

Este guia explica como implementar o fluxo completo de automação do WhatsApp para o sistema Agenda Livre, incluindo:

- ✅ Confirmação automática de agendamentos
- ⏰ Lembretes automáticos
- 💬 Processamento de respostas dos clientes
- 🔄 Gerenciamento de conexões WhatsApp

## Arquitetura do Sistema

### Componentes Principais

1. **Supabase Database**: Armazena agendamentos, configurações e logs
2. **Evolution API**: Interface com WhatsApp Business API
3. **n8n Workflows**: Automação e processamento de mensagens
4. **Frontend React**: Interface de configuração para profissionais

### Fluxo de Dados

```
Agendamento Criado → Trigger DB → n8n Confirmação → Evolution API → WhatsApp
                                      ↓
Cliente Responde ← WhatsApp ← Evolution API ← n8n Processamento ← Webhook
                                      ↓
Lembrete Agendado → Cron Job → n8n Lembrete → Evolution API → WhatsApp
```

## Estrutura do Banco de Dados

### Tabelas Principais

#### 1. appointments
```sql
- id (uuid)
- professional_id (uuid)
- client_name (text)
- client_phone (text)
- date (date)
- time (time)
- service_name (text)
- status (enum: scheduled, confirmed, cancelled)
- confirmation_sent (boolean)
- reminder_sent (boolean)
- client_confirmed (boolean)
```

#### 2. whatsapp_configs
```sql
- id (uuid)
- professional_id (uuid)
- confirmation_enabled (boolean)
- confirmation_template (text)
- reminder_enabled (boolean)
- reminder_template (text)
- reminder_delay_hours (integer)
```

#### 3. whatsapp_connection
```sql
- id (uuid)
- professional_id (uuid)
- instance_name (text)
- status (enum: disconnected, qr_ready, connected)
- qr_code (text)
- phone_number (text)
- evolution_api_url (text)
- evolution_api_key (text)
```

#### 4. automation_logs
```sql
- id (uuid)
- appointment_id (uuid)
- action_type (enum: confirmation, reminder)
- status (enum: scheduled, sent, failed)
- message_content (text)
- error_message (text)
- scheduled_for (timestamp)
- sent_at (timestamp)
```

#### 5. whatsapp_interactions
```sql
- id (uuid)
- professional_id (uuid)
- appointment_id (uuid)
- phone_number (text)
- message_type (enum: incoming, outgoing)
- message_content (text)
- response_action (enum: confirm, cancel, unclear)
```

## Workflows n8n

### 1. Workflow de Confirmação

**Arquivo**: `whatsapp-confirmation-workflow.json`

**Trigger**: Webhook POST `/whatsapp/confirmation`

**Fluxo**:
1. Recebe dados do agendamento
2. Valida informações obrigatórias
3. Busca configurações do profissional
4. Verifica conexão WhatsApp ativa
5. Formata mensagem com template personalizado
6. Envia via Evolution API
7. Registra log de automação
8. Atualiza status do agendamento

**Payload de Entrada**:
```json
{
  "appointment_id": "uuid",
  "professional_id": "uuid",
  "client_phone": "5511999999999"
}
```

### 2. Workflow de Lembrete

**Arquivo**: `whatsapp-reminder-workflow.json`

**Trigger**: Webhook POST `/whatsapp/reminder`

**Fluxo**:
1. Recebe dados do agendamento
2. Valida se agendamento ainda é válido
3. Verifica se lembrete não foi enviado
4. Busca configurações do profissional
5. Formata mensagem de lembrete
6. Envia via Evolution API
7. Registra log e atualiza agendamento

**Payload de Entrada**:
```json
{
  "appointment_id": "uuid",
  "professional_id": "uuid"
}
```

### 3. Workflow de Processamento de Respostas

**Arquivo**: `whatsapp-response-workflow.json`

**Trigger**: Webhook POST `/whatsapp/message-received`

**Fluxo**:
1. Recebe mensagem do cliente
2. Extrai dados da mensagem
3. Identifica profissional pela instância
4. Busca agendamentos pendentes do cliente
5. Processa resposta (SIM/NÃO/Unclear)
6. Atualiza status do agendamento
7. Envia resposta automática
8. Registra interação

### 4. Workflow de Gerenciamento de Conexão

**Arquivo**: `whatsapp_connection_workflow_multi_client_with_webhook.json`

**Trigger**: Webhook POST `/evolution-api/connection-status/:instanceName`

**Fluxo**:
1. Recebe eventos da Evolution API
2. Processa QR codes
3. Atualiza status de conexão
4. Gerencia instâncias órfãs
5. Notifica sobre mudanças de status

## Configuração Passo a Passo

### 1. Configurar Evolution API

```bash
# Instalar Evolution API
docker run -d \
  --name evolution-api \
  -p 8080:8080 \
  -e AUTHENTICATION_API_KEY="sua-chave-api" \
  -e WEBHOOK_URL="https://n8n.seu-dominio.com/webhook/evolution-api" \
  evolution-api/evolution-api
```

### 2. Importar Workflows no n8n

1. Acesse o painel do n8n
2. Vá em "Workflows" → "Import from File"
3. Importe os 4 arquivos JSON:
   - `whatsapp-confirmation-workflow.json`
   - `whatsapp-reminder-workflow.json`
   - `whatsapp-response-workflow.json`
   - `whatsapp_connection_workflow_multi_client_with_webhook.json`

### 3. Configurar Credenciais no n8n

#### Supabase API
- **URL**: Sua URL do Supabase
- **Key**: Chave de serviço do Supabase

#### Header Auth (Webhooks)
- **Name**: `Authorization`
- **Value**: `Bearer sua-chave-secreta`

#### ImgBB API (para QR codes)
- **API Key**: Sua chave da ImgBB

### 4. Configurar Webhooks da Evolution API

```javascript
// Configurar webhook para receber mensagens
const webhookConfig = {
  webhook: {
    url: "https://n8n.seu-dominio.com/webhook/whatsapp/message-received",
    events: ["messages.upsert"],
    webhook_by_events: true
  }
};
```

### 5. Configurar Triggers do Banco de Dados

```sql
-- Trigger para confirmação automática
CREATE OR REPLACE FUNCTION trigger_send_confirmation()
RETURNS TRIGGER AS $$
BEGIN
  -- Enviar webhook para n8n
  PERFORM net.http_post(
    url := 'https://n8n.seu-dominio.com/webhook/whatsapp/confirmation',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := json_build_object(
      'appointment_id', NEW.id,
      'professional_id', NEW.professional_id,
      'client_phone', NEW.client_phone
    )::text
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER appointment_confirmation_trigger
  AFTER INSERT ON appointments
  FOR EACH ROW
  EXECUTE FUNCTION trigger_send_confirmation();
```

### 6. Configurar Cron Job para Lembretes

```bash
# Adicionar ao crontab para executar a cada hora
0 * * * * cd /www/wwwroot/agenda_livre && node n8n/schedule-reminders.js
```

### 7. Configurar Variáveis de Ambiente

```bash
# .env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anonima
N8N_REMINDER_WEBHOOK_URL=https://n8n.seu-dominio.com/webhook/whatsapp/reminder
EVOLUTION_API_URL=https://evolution.seu-dominio.com
EVOLUTION_API_KEY=sua-chave-evolution
```

## Templates de Mensagem

### Variáveis Disponíveis

- `{clientName}`: Nome do cliente
- `{date}`: Data do agendamento (formato brasileiro)
- `{time}`: Horário do agendamento
- `{serviceName}`: Nome do serviço
- `{professionalName}`: Nome do profissional
- `{hoursUntil}`: Horas até o agendamento (apenas lembretes)

### Exemplos de Templates

#### Confirmação
```
Olá {clientName}! 👋

Confirmamos seu agendamento:
📅 Data: {date}
⏰ Horário: {time}
💼 Serviço: {serviceName}
👨‍⚕️ Profissional: {professionalName}

Responda SIM para confirmar ou NÃO para cancelar.
```

#### Lembrete
```
Oi {clientName}! ⏰

Lembramos que você tem um agendamento amanhã:
📅 {date} às {time}
💼 {serviceName}

Confirme sua presença respondendo SIM.
Para cancelar, responda NÃO.
```

## Monitoramento e Logs

### Dashboard de Automação

Use a view `automation_dashboard` para monitorar:

```sql
SELECT * FROM automation_dashboard 
WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'
ORDER BY created_at DESC;
```

### Métricas Importantes

- Taxa de confirmação de mensagens enviadas
- Taxa de resposta dos clientes
- Tempo médio de resposta
- Falhas de envio por profissional
- Status das conexões WhatsApp

### Logs de Debug

```sql
-- Ver logs de automação
SELECT 
  al.*,
  a.client_name,
  a.date,
  a.time
FROM automation_logs al
JOIN appointments a ON al.appointment_id = a.id
WHERE al.created_at >= CURRENT_DATE
ORDER BY al.created_at DESC;

-- Ver interações WhatsApp
SELECT *
FROM whatsapp_interactions
WHERE created_at >= CURRENT_DATE
ORDER BY created_at DESC;
```

## Solução de Problemas

### Problemas Comuns

#### 1. Mensagens não são enviadas
- Verificar se a conexão WhatsApp está ativa
- Validar credenciais da Evolution API
- Verificar logs do n8n
- Confirmar configurações do webhook

#### 2. QR Code não aparece
- Verificar se a instância existe na Evolution API
- Validar chave da ImgBB
- Verificar logs de upload de imagem

#### 3. Respostas não são processadas
- Confirmar webhook da Evolution API
- Verificar se o número está formatado corretamente
- Validar se há agendamentos pendentes

#### 4. Lembretes não são enviados
- Verificar se o cron job está rodando
- Validar configurações de delay
- Confirmar se o agendamento não foi cancelado

### Comandos de Debug

```bash
# Testar webhook de confirmação
curl -X POST https://n8n.seu-dominio.com/webhook/whatsapp/confirmation \
  -H "Content-Type: application/json" \
  -d '{
    "appointment_id": "uuid-do-agendamento",
    "professional_id": "uuid-do-profissional",
    "client_phone": "5511999999999"
  }'

# Testar script de lembretes
node n8n/schedule-reminders.js

# Verificar status da Evolution API
curl -H "apikey: sua-chave" \
  https://evolution.seu-dominio.com/instance/connectionState/instancia
```

## Segurança

### Boas Práticas

1. **Autenticação**: Use chaves API seguras para todos os webhooks
2. **Validação**: Sempre valide dados de entrada nos workflows
3. **Rate Limiting**: Configure limites de taxa na Evolution API
4. **Logs**: Monitore logs para detectar atividades suspeitas
5. **Backup**: Faça backup regular das configurações

### Configurações de Segurança

```sql
-- RLS (Row Level Security) já configurado nas tabelas
-- Apenas profissionais podem ver seus próprios dados

-- Política para automation_logs
CREATE POLICY "Profissionais podem ver seus logs" ON automation_logs
  FOR SELECT USING (
    appointment_id IN (
      SELECT id FROM appointments 
      WHERE professional_id = auth.uid()
    )
  );
```

## Conclusão

Com esta implementação, o sistema Agenda Livre terá:

- ✅ Automação completa de confirmações
- ⏰ Sistema inteligente de lembretes
- 💬 Processamento automático de respostas
- 📊 Monitoramento e métricas detalhadas
- 🔒 Segurança e isolamento por profissional
- 🚀 Escalabilidade para múltiplos profissionais

O fluxo é totalmente automatizado e requer mínima intervenção manual, proporcionando uma excelente experiência tanto para profissionais quanto para clientes.