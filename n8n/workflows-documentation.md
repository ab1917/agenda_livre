# Documentação dos Workflows WhatsApp - Agenda Livre

## Visão Geral

Este documento descreve os workflows n8n criados e aprimorados para automação do WhatsApp no sistema Agenda Livre. Todos os workflows foram otimizados com validações robustas, normalização de telefones, logs detalhados e templates de mensagens profissionais.

## Workflows Disponíveis

### 1. WhatsApp Confirmation Workflow - Enhanced
**Arquivo:** `whatsapp-confirmation-workflow.json`  
**Webhook:** `https://n8n.ab7digital.com.br/webhook/whatsapp/confirmation`

**Funcionalidade:**
- Envio de mensagens de confirmação de agendamento
- Validação e normalização de números de telefone
- Templates de mensagem personalizáveis com variáveis dinâmicas
- Logs detalhados de automação
- Atualização de status do agendamento

**Parâmetros de Entrada:**
```json
{
  "appointment_id": "123",
  "professional_id": "456",
  "client_phone": "11999999999"
}
```

**Melhorias Implementadas:**
- Normalização automática de telefone (adiciona código do país 55)
- Template padrão com formatação rica em markdown
- Variáveis de data detalhadas (dia da semana, mês por extenso)
- Logs com informações completas (message_id, instance_name, details)
- Campos adicionais na atualização do agendamento

### 2. 🤖 Agente de Resposta Automática WhatsApp (NOVO)
**Arquivo:** `whatsapp-agent-response-processor.json`  
**Webhook:** `https://n8n.ab7digital.com.br/webhook/whatsapp/agent-response`

**Funcionalidade:**
- Sistema inteligente que processa respostas automáticas dos clientes
- Análise avançada de conteúdo com IA de palavras-chave
- Atualização automática de status baseada na resposta
- Envio de mensagens de feedback personalizadas
- Integração direta com Evolution API

**Parâmetros de Entrada:**
```json
{
  "phone": "5511999999999",
  "message": "SIM",
  "instance_name": "agenda_livre",
  "messageId": "msg_id_123",
  "timestamp": "2024-01-15T10:00:00Z"
}
```

**Comandos Suportados:**
- ✅ **SIM** - "sim", "confirmo", "ok", "confirmar", "✅"
- ❌ **CANCELAR** - "não", "nao", "cancelar", "cancel", "❌"
- 📅 **REAGENDAR** - "reagendar", "remarcar", "mudar", "📅"

**Processo Inteligente:**
1. Recebe mensagem do cliente via Evolution API
2. Analisa o conteúdo usando IA de palavras-chave
3. Identifica a intenção (confirmar/cancelar/reagendar)
4. Busca agendamentos relevantes do cliente
5. Atualiza status do agendamento automaticamente
6. Envia mensagem de confirmação personalizada
7. Registra logs detalhados da interação

### 3. WhatsApp Response Processing Workflow (Legacy)
**Arquivo:** `whatsapp-response-processing-workflow.json`  
**Webhook:** `https://n8n.ab7digital.com.br/webhook/whatsapp/response`

**Funcionalidade:**
- Versão anterior do processamento de respostas
- Substituído pelo novo sistema de Agente
- Mantido para compatibilidade

**Status:** ⚠️ Descontinuado - Use o Agente de Resposta Automática

### 3. WhatsApp Reminder Workflow - Enhanced
**Arquivo:** `whatsapp-reminder-workflow.json`  
**Webhook:** `https://n8n.ab7digital.com.br/webhook/whatsapp/reminder`

**Funcionalidade:**
- Envio de lembretes automáticos de agendamento
- Validação de prazo e status do agendamento
- Cálculo dinâmico de tempo restante
- Templates personalizáveis com informações detalhadas

**Parâmetros de Entrada:**
```json
{
  "appointment_id": "123",
  "professional_id": "456"
}
```

**Melhorias Implementadas:**
- Template padrão mais completo com emojis e formatação
- Cálculo de dias/horas restantes até o agendamento
- Validações de status (não envia se já cancelado ou lembrete já enviado)
- Logs detalhados com informações do cliente e serviço

### 4. WhatsApp Auto Scheduling Workflow
**Arquivo:** `whatsapp-auto-scheduling-workflow.json`  
**Webhook:** `https://n8n.ab7digital.com.br/webhook/whatsapp/auto-schedule`

**Funcionalidade:**
- Agendamento automático baseado em disponibilidade
- Busca do primeiro horário disponível na data solicitada
- Criação automática do agendamento
- Atualização da disponibilidade de horários
- Mensagens de confirmação ou erro

**Parâmetros de Entrada:**
```json
{
  "professional_id": "456",
  "service_id": "789",
  "client_phone": "11999999999",
  "client_name": "João Silva",
  "preferred_date": "2024-01-15",
  "client_email": "joao@email.com",
  "notes": "Observações"
}
```

**Fluxo de Funcionamento:**
1. Validação dos dados de entrada
2. Busca do serviço e verificação de existência
3. Consulta de horários disponíveis na data
4. Criação do agendamento se houver disponibilidade
5. Atualização da tabela de horários disponíveis
6. Envio de mensagem de confirmação ou erro

### 5. WhatsApp Management Workflow - Cancel & Reschedule
**Arquivo:** `whatsapp-management-workflow.json`  
**Webhook:** `https://n8n.ab7digital.com.br/webhook/whatsapp/management`

**Funcionalidade:**
- Cancelamento de agendamentos via WhatsApp
- Reagendamento com verificação de disponibilidade
- Validações de prazo mínimo (2 horas de antecedência)
- Liberação e reserva automática de horários
- Mensagens de confirmação personalizadas

**Parâmetros de Entrada:**

**Para Cancelamento:**
```json
{
  "appointment_id": "123",
  "action": "cancel",
  "client_phone": "11999999999"
}
```

**Para Reagendamento:**
```json
{
  "appointment_id": "123",
  "action": "reschedule",
  "client_phone": "11999999999",
  "new_date": "2024-01-20",
  "new_time": "14:00"
}
```

**Validações Implementadas:**
- Verificação de existência do agendamento
- Conferência do telefone do cliente
- Validação de prazo mínimo para modificações
- Verificação de disponibilidade para reagendamento
- Prevenção de modificações em agendamentos já cancelados

## Estrutura de Logs

Todos os workflows registram logs detalhados na tabela `automation_logs` com os seguintes campos:

```sql
- appointment_id: ID do agendamento
- professional_id: ID do profissional
- action_type: Tipo de ação (confirmation, reminder, auto_schedule, etc.)
- status: Status da operação (sent, failed, success)
- message_content: Conteúdo da mensagem enviada
- phone_number: Número de telefone normalizado
- instance_name: Nome da instância WhatsApp
- message_id: ID da mensagem retornado pela Evolution API
- error_message: Mensagem de erro (se houver)
- details: Informações adicionais em JSON
- sent_at: Timestamp do envio
- created_at: Timestamp de criação do log
```

## Normalização de Telefones

Todos os workflows implementam normalização automática de números de telefone:

```javascript
// Remove caracteres não numéricos
let phone = phoneNumber.toString().replace(/\D/g, '');

// Adiciona código do país se necessário
if (phone.length === 11 && phone.startsWith('11')) {
  phone = '55' + phone; // 5511999999999
} else if (phone.length === 10) {
  phone = '5511' + phone; // 5511999999999
} else if (phone.length === 11 && !phone.startsWith('55')) {
  phone = '55' + phone; // 5511999999999
}
```

## Templates de Mensagem

### Variáveis Disponíveis

Todos os templates suportam as seguintes variáveis:

- `{clientName}` - Nome do cliente
- `{date}` - Data formatada (DD/MM/AAAA)
- `{weekday}` - Dia da semana por extenso
- `{day}` - Dia do mês (01-31)
- `{month}` - Mês por extenso
- `{year}` - Ano (AAAA)
- `{time}` - Horário (HH:MM)
- `{serviceName}` - Nome do serviço
- `{professionalName}` - Nome do profissional
- `{hoursUntil}` - Horas até o agendamento
- `{daysUntil}` - Dias até o agendamento

### Exemplo de Template Personalizado

```
🔔 *Confirmação de Agendamento*

Olá {clientName}! 👋

Seu agendamento foi confirmado:

📅 *Data:* {weekday}, {day} de {month}
⏰ *Horário:* {time}
💼 *Serviço:* {serviceName}
👨‍⚕️ *Profissional:* {professionalName}

Por favor, confirme sua presença respondendo:
✅ *SIM* - para confirmar
❌ *NÃO* - para cancelar
📅 *REAGENDAR* - para remarcar

Obrigado! 😊
```

## Configuração no n8n

### Credenciais Necessárias

1. **Supabase API** (`supabase-main`)
   - URL: `https://oujlbmfqsgwsxddgualz.supabase.co`
   - Service Role Key: [Configurar no n8n]

2. **Webhook Auth** (`webhook-auth`)
   - Header: `Authorization`
   - Value: `Bearer [token]`

### Importação dos Workflows

1. Acesse o n8n: `https://n8n.ab7digital.com.br`
2. Vá em "Workflows" > "Import from file"
3. Selecione o arquivo JSON do workflow
4. Configure as credenciais necessárias
5. Ative o workflow

### URLs dos Webhooks

Após importar e ativar os workflows, as seguintes URLs estarão disponíveis:

- **Confirmação:** `https://n8n.ab7digital.com.br/webhook/whatsapp/confirmation`
- **Resposta:** `https://n8n.ab7digital.com.br/webhook/whatsapp/response`
- **Lembrete:** `https://n8n.ab7digital.com.br/webhook/whatsapp/reminder`
- **Agendamento Automático:** `https://n8n.ab7digital.com.br/webhook/whatsapp/auto-schedule`
- **Gerenciamento:** `https://n8n.ab7digital.com.br/webhook/whatsapp/management`

## Integração com o Sistema

### No Frontend (React)

Para integrar os workflows no sistema React, utilize as funções existentes em `evolutionApi.ts`:

```typescript
// Enviar confirmação
await sendConfirmationMessage(appointmentId, professionalId, clientPhone);

// Enviar lembrete
await sendReminderMessage(appointmentId, professionalId);
```

### No Backend (Supabase Functions)

Os workflows podem ser chamados diretamente via HTTP requests ou integrados às funções Edge do Supabase.

## Monitoramento e Logs

### Consulta de Logs

```sql
-- Logs de automação por período
SELECT * FROM automation_logs 
WHERE created_at >= '2024-01-01' 
ORDER BY created_at DESC;

-- Estatísticas de envio
SELECT 
  action_type,
  status,
  COUNT(*) as total
FROM automation_logs 
GROUP BY action_type, status;

-- Logs com erro
SELECT * FROM automation_logs 
WHERE status = 'failed' 
ORDER BY created_at DESC;
```

### Métricas Importantes

- Taxa de entrega de mensagens
- Tempo de resposta dos webhooks
- Erros por tipo de ação
- Volume de mensagens por período

## Troubleshooting

### Problemas Comuns

1. **Mensagem não enviada**
   - Verificar se a instância WhatsApp está conectada
   - Validar se o número de telefone está correto
   - Conferir logs de erro na tabela `automation_logs`

2. **Webhook não responde**
   - Verificar se o workflow está ativo no n8n
   - Validar credenciais do Supabase
   - Conferir se a autenticação do webhook está correta

3. **Agendamento não encontrado**
   - Verificar se o `appointment_id` existe na tabela `appointments`
   - Conferir se o `professional_id` está correto

### Logs de Debug

Todos os workflows incluem logs detalhados no console do n8n. Para debugar:

1. Acesse o workflow no n8n
2. Execute manualmente com dados de teste
3. Verifique os logs de cada nó
4. Analise os dados passados entre os nós

## Novos Workflows Aprimorados (2024)

### WhatsApp Confirmação - Agenda Livre (Enhanced)
**Arquivo:** `whatsapp-confirmation-enhanced.json`  
**Webhook:** `https://n8n.ab7digital.com.br/webhook/whatsapp/confirmation`

**Melhorias implementadas:**
- ✅ Validação robusta de dados de entrada
- ✅ Normalização automática de telefones brasileiros
- ✅ Busca automática de informações de serviço e profissional
- ✅ Templates personalizáveis com mais variáveis
- ✅ Logs detalhados na tabela `automation_logs`
- ✅ Atualização correta dos campos do agendamento
- ✅ Agendamento automático de lembretes

**Parâmetros de Entrada:**
```json
{
  "appointment_id": "uuid-do-agendamento",
  "number": "5511999999999"
}
```

### WhatsApp Lembrete - Agenda Livre (Enhanced)
**Arquivo:** `whatsapp-reminder-enhanced.json`  
**Webhook:** `https://n8n.ab7digital.com.br/webhook/whatsapp/reminder`

**Melhorias implementadas:**
- ✅ Validação de horário mínimo (1 hora antes)
- ✅ Cálculo dinâmico de tempo restante
- ✅ Saudações personalizadas por horário
- ✅ Templates mais ricos com emojis
- ✅ Verificação de status do agendamento
- ✅ Logs detalhados com metadados

**Parâmetros de Entrada:**
```json
{
  "appointment_id": "uuid-do-agendamento"
}
```

## Sistema de Lembretes Automáticos

### Script Cron para Lembretes
**Arquivo:** `schedule-reminders-cron.js`

Este script deve ser executado via cron job para enviar lembretes automaticamente baseado na configuração de cada profissional.

**Configuração do Cron:**
```bash
# Executar a cada 30 minutos
*/30 * * * * /usr/bin/node /path/to/schedule-reminders-cron.js >> /var/log/whatsapp-reminders.log 2>&1
```

**Funcionalidades:**
- 🔍 Busca agendamentos que precisam de lembrete
- ⚙️ Verifica configuração individual de cada profissional
- 📱 Confirma se WhatsApp está conectado
- ⏰ Calcula horário correto baseado no `reminder_delay_hours`
- 📊 Registra logs detalhados de cada tentativa
- 🛡️ Tratamento robusto de erros

### Configuração por Profissional

Cada profissional pode configurar:
- `reminder_enabled`: Se lembretes estão habilitados
- `reminder_delay_hours`: Quantas horas antes enviar (1, 2, 4, 12, 24, 48)
- `reminder_template`: Template personalizado da mensagem

## Scripts de Configuração e Teste

### Setup Automático
**Arquivo:** `setup-whatsapp-workflows.sh`

Script para importar e configurar automaticamente os workflows no n8n.

**Uso:**
```bash
export N8N_URL=https://n8n.ab7digital.com.br
export N8N_API_KEY=sua-api-key
./setup-whatsapp-workflows.sh
```

### Testes Automatizados
**Arquivo:** `test-whatsapp-workflows.js`

Script para testar os workflows com dados reais.

**Uso:**
```bash
node test-whatsapp-workflows.js
```

**O que testa:**
- ✅ Criação de agendamento de teste
- ✅ Webhook de confirmação
- ✅ Webhook de lembrete
- ✅ Logs de automação
- ✅ Atualizações no banco de dados
- ✅ Limpeza automática dos dados de teste

## Estrutura de Logs Aprimorada

### Tabela automation_logs

Os novos workflows registram logs mais detalhados:

```sql
{
  "professional_id": "uuid",
  "instance_name": "nome-da-instancia",
  "event_type": "confirmation|reminder",
  "status": "sent|failed",
  "event_data": {
    "appointment_id": "uuid",
    "client_name": "Nome do Cliente",
    "service_name": "Nome do Serviço",
    "phone": "5511999999999",
    "hours_until": 24
  },
  "metadata": {
    "message_id": "id-da-mensagem-whatsapp",
    "formatted_date": "15/01/2024",
    "formatted_time": "14:00",
    "days_until": 1,
    "greeting": "Boa tarde"
  },
  "error_message": null,
  "processed_at": "2024-01-15T10:00:00Z"
}
```

## Integração com o Sistema React

### Hook useWhatsAppIntegration

O hook já está preparado para usar os novos webhooks:

```typescript
// Enviar confirmação
const result = await sendConfirmation({
  id: appointmentId,
  client_phone: clientPhone,
  // ... outros dados
});

// O hook automaticamente chama:
// POST /webhook/whatsapp/confirmation
```

### Agendamento de Lembretes

Os lembretes são agendados automaticamente quando:
1. ✅ Confirmação é enviada com sucesso
2. ✅ Profissional tem `reminder_enabled: true`
3. ✅ Agendamento é no futuro
4. ✅ Horário do lembrete é no futuro

## Monitoramento e Métricas

### Queries Úteis

```sql
-- Estatísticas de envio por profissional
SELECT 
  p.name as professional_name,
  al.event_type,
  al.status,
  COUNT(*) as total,
  DATE(al.created_at) as date
FROM automation_logs al
JOIN professionals p ON p.id = al.professional_id
WHERE al.created_at >= NOW() - INTERVAL '7 days'
GROUP BY p.name, al.event_type, al.status, DATE(al.created_at)
ORDER BY date DESC, professional_name;

-- Lembretes pendentes
SELECT 
  a.id,
  a.client_name,
  a.appointment_date,
  a.appointment_time,
  wc.reminder_delay_hours,
  (TIMESTAMP(a.appointment_date, a.appointment_time) - INTERVAL wc.reminder_delay_hours HOUR) as reminder_time
FROM appointments a
JOIN whatsapp_configs wc ON wc.professional_id = a.professional_id
WHERE a.status = 'scheduled'
  AND a.reminder_sent = false
  AND wc.reminder_enabled = true
  AND (TIMESTAMP(a.appointment_date, a.appointment_time) - INTERVAL wc.reminder_delay_hours HOUR) <= NOW()
ORDER BY reminder_time;
```

## Próximos Passos

1. ✅ **Lembretes automáticos implementados**
2. **Adicionar suporte a mídia** (imagens, documentos)
3. **Criar dashboard de métricas** de automação
4. **Implementar templates por profissional**
5. **Adicionar integração com calendário**
6. **Sistema de retry para falhas**
7. **Webhooks de status de entrega**

---

**Última atualização:** Janeiro 2024  
**Versão:** 2.0  
**Autor:** Sistema Agenda Livre