# 🔗 Conexão entre Fluxo de Lembretes e Agente de Resposta

## 🎯 Objetivo

Este documento explica como conectar o fluxo de lembretes automáticos (`whatsapp-reminder-automatic.json`) ao agente de resposta (`whatsapp-agent-webhook-config.json`) para que o sistema possa:

1. ✅ **Enviar lembretes automáticos** aos clientes
2. 📱 **Capturar respostas** dos clientes via WhatsApp
3. 🤖 **Processar automaticamente** as respostas (confirmar, cancelar, reagendar)
4. 📊 **Registrar todas as interações** para controle

## 🔄 Fluxo de Funcionamento

### 1. 🔔 Envio de Lembrete
```
Fluxo de Lembretes → Envia mensagem → Notifica Agente
```

### 2. 📱 Resposta do Cliente
```
Cliente responde → Evolution API → Webhook → Agente processa
```

### 3. 🤖 Processamento Automático
```
Agente analisa → Atualiza BD → Envia confirmação
```

## ⚙️ Configurações Necessárias

### 1. 🔧 Fluxo de Lembretes (`whatsapp-reminder-automatic.json`)

**Modificações realizadas:**
- ✅ Adicionado nó "Notificar Agente - Lembrete Enviado"
- ✅ Configurado webhook para `https://n8n.ab7digital.com.br/webhook/whatsapp-response`
- ✅ Conectado após o envio da mensagem

**Dados enviados ao agente:**
```json
{
  "type": "reminder_sent",
  "appointment_id": "uuid-do-agendamento",
  "client_phone": "5511999999999",
  "client_name": "Nome do Cliente",
  "instance_name": "instancia-whatsapp",
  "reminder_key": "chave-unica-lembrete",
  "reminder_type": "default|urgent|followup",
  "hours_before": 24,
  "sent_at": "2024-01-15T10:30:00.000Z"
}
```

### 2. 🤖 Agente de Resposta (`whatsapp-agent-webhook-config.json`)

**Modificações realizadas:**
- ✅ Adicionado detecção de tipo de mensagem
- ✅ Adicionado switch para direcionar fluxo
- ✅ Adicionado registro de lembretes enviados
- ✅ Mantido processamento de respostas de clientes

**Novos nós:**
- **Switch - Tipo de Mensagem**: Direciona baseado no tipo
- **Registrar Lembrete Enviado**: Salva na tabela `reminder_tracking`

### 3. 📊 Tabela de Controle (`reminder_tracking`)

**Estrutura necessária:**
```sql
CREATE TABLE reminder_tracking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id UUID REFERENCES appointments(id),
  client_phone VARCHAR(20),
  client_name VARCHAR(255),
  instance_name VARCHAR(100),
  reminder_key VARCHAR(255) UNIQUE,
  reminder_type VARCHAR(50),
  hours_before INTEGER,
  sent_at TIMESTAMP,
  status VARCHAR(50) DEFAULT 'sent',
  awaiting_response BOOLEAN DEFAULT true,
  response_received_at TIMESTAMP,
  response_action VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

## 🔗 Webhooks Configurados

### 1. 📤 Notificação de Lembrete Enviado
```
URL: https://n8n.ab7digital.com.br/webhook/whatsapp-response
Método: POST
Autenticação: Header Auth
Origem: Fluxo de Lembretes
Destino: Agente de Resposta
```

### 2. 📥 Mensagens do WhatsApp
```
URL: https://n8n.ab7digital.com.br/webhook/whatsapp-response
Método: POST
Origem: Evolution API
Destino: Agente de Resposta
Eventos: MESSAGES_UPSERT
```

## 🎯 Tipos de Mensagem Processadas

### 1. 🔔 Notificação de Lembrete (`type: "reminder_sent"`)
- ✅ Registra na tabela `reminder_tracking`
- ✅ Marca como "aguardando resposta"
- ✅ Não envia resposta ao cliente

### 2. 📱 Mensagem do Cliente (`type: "client_message"`)
- ✅ Busca agendamentos do cliente
- ✅ Analisa intenção com IA
- ✅ Atualiza status do agendamento
- ✅ Envia resposta de confirmação
- ✅ Atualiza `reminder_tracking` se houver

## 📋 Exemplo de Funcionamento Completo

### 1. 🔔 Sistema envia lembrete
```
⏰ Lembrete de Agendamento

Olá João! 👋

Lembramos que você tem um agendamento marcado:

📅 Data: Segunda-feira, 15 de Janeiro de 2024
⏰ Horário: 14:30

Por favor, confirme sua presença respondendo:
✅ SIM - para confirmar
❌ CANCELAR - para cancelar
📅 REAGENDAR - para remarcar

Obrigado! 😊
```

### 2. 📊 Sistema registra lembrete enviado
```json
{
  "appointment_id": "123e4567-e89b-12d3-a456-426614174000",
  "client_phone": "5511999999999",
  "reminder_key": "123e4567_24h_default",
  "status": "sent",
  "awaiting_response": true
}
```

### 3. 📱 Cliente responde
```
Cliente: "SIM"
```

### 4. 🤖 Sistema processa resposta
- ✅ Identifica intenção: "CONFIRMAR"
- ✅ Atualiza agendamento: `status = 'confirmed'`
- ✅ Atualiza tracking: `awaiting_response = false`
- ✅ Envia confirmação ao cliente

### 5. ✅ Confirmação enviada
```
✅ Agendamento Confirmado!

Obrigado por confirmar seu agendamento:
📅 Data: 15/01/2024
⏰ Horário: 14:30
💼 Serviço: Consulta

Aguardamos você! 😊
```

## 🔍 Monitoramento e Logs

### 📊 Verificar lembretes enviados
```sql
SELECT 
  rt.*,
  a.client_name,
  a.appointment_date,
  a.appointment_time,
  a.status as appointment_status
FROM reminder_tracking rt
JOIN appointments a ON rt.appointment_id = a.id
WHERE rt.sent_at >= CURRENT_DATE
ORDER BY rt.sent_at DESC;
```

### 📈 Métricas de resposta
```sql
SELECT 
  reminder_type,
  COUNT(*) as total_sent,
  COUNT(CASE WHEN NOT awaiting_response THEN 1 END) as responses_received,
  ROUND(
    COUNT(CASE WHEN NOT awaiting_response THEN 1 END) * 100.0 / COUNT(*), 
    2
  ) as response_rate
FROM reminder_tracking
WHERE sent_at >= CURRENT_DATE - INTERVAL '7 days'
GROUP BY reminder_type;
```

### 🔍 Logs detalhados
```sql
SELECT *
FROM automation_logs
WHERE event_type IN ('REMINDER_SENT', 'CLIENT_RESPONSE')
ORDER BY created_at DESC
LIMIT 50;
```

## ✅ Checklist de Ativação

### 1. 🔧 Configurações do Banco
- [ ] Tabela `reminder_tracking` criada
- [ ] Permissões do Supabase configuradas
- [ ] Índices criados para performance

### 2. 🔗 Webhooks
- [ ] Evolution API configurado para enviar `MESSAGES_UPSERT`
- [ ] Webhook `whatsapp-response` ativo
- [ ] Credenciais de autenticação configuradas

### 3. 📱 Fluxos n8n
- [ ] `whatsapp-reminder-automatic.json` importado e ativo
- [ ] `whatsapp-agent-webhook-config.json` importado e ativo
- [ ] Credenciais Supabase configuradas
- [ ] Credenciais Evolution API configuradas

### 4. 🧪 Testes
- [ ] Teste de envio de lembrete
- [ ] Teste de resposta "SIM"
- [ ] Teste de resposta "CANCELAR"
- [ ] Teste de resposta "REAGENDAR"
- [ ] Verificação de logs

## 🚨 Troubleshooting

### ❌ Lembrete não é registrado no agente
**Verificar:**
1. URL do webhook está correta
2. Credenciais de autenticação
3. Fluxo do agente está ativo
4. Logs do n8n para erros

### ❌ Resposta do cliente não é processada
**Verificar:**
1. Evolution API está enviando webhooks
2. Formato da mensagem está correto
3. Agendamento existe no banco
4. Telefone do cliente está correto

### ❌ Status do agendamento não é atualizado
**Verificar:**
1. Permissões do Supabase
2. Estrutura da tabela `appointments`
3. Logs de erro no n8n
4. Análise da IA está funcionando

## 📞 Suporte

Para dúvidas ou problemas:
1. 📊 Verificar logs na tabela `automation_logs`
2. 🔍 Analisar execuções dos workflows no n8n
3. 📱 Testar manualmente enviando mensagens
4. 🗃️ Verificar dados na tabela `reminder_tracking`

---

**✅ Sistema integrado e pronto para uso!**

Após seguir este guia, o sistema estará completamente integrado, permitindo que os lembretes automáticos sejam enviados e as respostas dos clientes sejam processadas automaticamente.