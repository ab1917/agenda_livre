# Fluxo de Integração WhatsApp com n8n e Evolution API

## Diagrama de Fluxo Completo

```
┌─────────────────┐     ┌──────────────────────────────────┐     ┌───────────────────────────────┐
│                 │     │                                  │     │                               │
│  Agenda Livre   │────▶│            Supabase             │────▶│             n8n               │
│  (Frontend)     │     │  (Banco/API/Edge Functions)      │     │  (Orquestrador/Automação)     │
│                 │     │                                  │     │                               │
└─────────────────┘     └──────────────────────────────────┘     └───────────────┬───────────────┘
        │                            ▲                                           │
        │                            │                                           │
        │                            │                                           ▼
        │                            │                               ┌───────────────────────────┐
        │                            │                               │                           │
        │                            │                               │       Evolution API       │
        │                            │                               │   (Gateway WhatsApp)      │
        │                            │                               │                           │
        │                            │                               └───────────────┬───────────┘
        │                            │                                               │
        ▼                            │                                               ▼
┌─────────────────┐      ┌──────────────────────┐              ┌───────────────────────────────┐
│                 │      │                      │              │                               │
│   Profissional  │      │  Painel de Controle  │◀─────────────│          Cliente              │
│  (Dashboard)    │      │  (Monitoramento)     │              │        (WhatsApp)             │
│                 │      │                      │              │                               │
└─────────────────┘      └──────────────────────┘              └───────────────────────────────┘
```

## Fluxo Detalhado

### 1. Processo de Agendamento

1. **Cliente acessa a agenda e faz agendamento**
   - Acessa link personalizado: `https://agendalivre.app/[profissional]/[slug]`
   - Seleciona serviço, data e horário disponíveis
   - Preenche dados pessoais (nome, telefone WhatsApp, email)
   - Confirma agendamento e recebe código de confirmação na tela

2. **Agenda Livre (Frontend) processa o agendamento**
   - Valida os dados do formulário
   - Gera código de confirmação alfanumérico único
   - Chama a API do Supabase para salvar o agendamento
   - Chama a função Edge do Supabase para iniciar o fluxo de automação

3. **Supabase armazena os dados**
   - Insere registro na tabela `appointments`
   - Executa trigger que insere registro na tabela `automation_logs` com status "pending"
   - A função Edge `send-whatsapp` é chamada com os dados do agendamento

### 2. Processo de Confirmação

4. **Função Edge do Supabase (`send-whatsapp`)**
   - Recebe os dados do agendamento e log_id
   - Atualiza o status do log para "processing"
   - Chama o webhook do n8n com os dados formatados
   - URL: `https://n8n.ab7digital.com.br/webhook/agenda-livre/appointment-confirmation`

5. **n8n processa o webhook de confirmação**
   - Recebe dados via webhook (appointment_id, client_name, phone, etc.)
   - Formata mensagem de confirmação personalizada
   - Chama a Evolution API para enviar WhatsApp
   - URL: `https://evo.ab7digital.com.br/message/sendText/default`
   - Atualiza o status na tabela `automation_logs` para "sent" ou "failed"
   - Agenda o lembrete para envio futuro (1 dia antes)

6. **Evolution API envia mensagem de confirmação**
   - Conecta com o WhatsApp do número configurado
   - Envia mensagem personalizada para o cliente com:
     - Nome do cliente
     - Detalhes do agendamento (data, hora, profissional, serviço)
     - Código de confirmação
     - Instruções para reagendamento/cancelamento
   - Retorna ID da mensagem e status para o n8n

### 3. Processo de Lembrete

7. **n8n agenda lembrete automático**
   - Cria um job agendado para 1 dia antes do agendamento
   - Armazena os dados necessários para o lembrete
   - Insere registro na tabela `automation_logs` com status "scheduled" e action_type "reminder"

8. **n8n executa o lembrete no momento agendado**
   - Quando chegar o momento, o job é ativado
   - Busca os dados atualizados do agendamento no Supabase
   - Formata mensagem de lembrete personalizada
   - Chama a Evolution API para enviar WhatsApp
   - Atualiza o status na tabela `automation_logs` para "sent"

9. **Evolution API envia mensagem de lembrete**
   - Envia mensagem personalizada para o cliente com:
     - Lembrete do agendamento para o dia seguinte
     - Detalhes do agendamento
     - Opções para confirmar, reagendar ou cancelar

### 4. Processo de Interação do Cliente

10. **Cliente recebe e pode interagir com as mensagens**
    - Confirma presença respondendo "OK" ou "CONFIRMAR"
    - Solicita reagendamento respondendo "REAGENDAR"
    - Solicita cancelamento respondendo "CANCELAR"

11. **Evolution API recebe resposta e envia para n8n**
    - Configura webhook para receber mensagens: `https://n8n.ab7digital.com.br/webhook/evolution-api/messages`
    - Quando o cliente responde, envia os dados da mensagem para o n8n

12. **n8n processa a resposta do cliente**
    - Analisa o conteúdo da mensagem
    - Identifica a intenção (confirmar, reagendar, cancelar)
    - Atualiza o status do agendamento no Supabase
    - Registra a interação na tabela `whatsapp_interactions`
    - Envia mensagem de confirmação da ação

13. **Supabase atualiza os dados do agendamento**
    - Atualiza o status do agendamento conforme a resposta do cliente
    - Registra a confirmação, reagendamento ou cancelamento
    - Notifica o profissional sobre a alteração (opcional)

### 5. Monitoramento e Gestão

14. **Painel de Controle para Profissionais**
    - Visualiza todos os agendamentos e seus status
    - Monitora as interações de WhatsApp com os clientes
    - Acessa logs de automação para diagnóstico
    - Pode reenviar mensagens ou reagendar lembretes manualmente

## Estrutura de Dados no Supabase

### Tabela: `appointments`
```sql
CREATE TABLE appointments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  professional_id UUID REFERENCES professionals(id),
  service_id UUID REFERENCES services(id),
  client_name TEXT NOT NULL,
  client_email TEXT NOT NULL,
  client_phone TEXT NOT NULL,
  appointment_date DATE NOT NULL,
  appointment_time TIME NOT NULL,
  confirmation_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  payment_status TEXT DEFAULT 'pending',
  payment_method TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Tabela: `automation_logs`
```sql
CREATE TABLE automation_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  appointment_id UUID REFERENCES appointments(id),
  action_type TEXT NOT NULL, -- 'confirmation', 'reminder', 'cancellation'
  status TEXT NOT NULL, -- 'pending', 'sent', 'failed', 'delivered', 'read'
  whatsapp_message_id TEXT,
  message_content TEXT,
  error_message TEXT,
  scheduled_for TIMESTAMP WITH TIME ZONE,
  executed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Tabela: `whatsapp_interactions`
```sql
CREATE TABLE whatsapp_interactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  appointment_id UUID REFERENCES appointments(id),
  message_id TEXT,
  message_type TEXT NOT NULL, -- 'inbound', 'outbound'
  message_content TEXT NOT NULL,
  response_action TEXT, -- 'confirm', 'reschedule', 'cancel', null
  processed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```
