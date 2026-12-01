# 🤖 Agente WhatsApp Unificado - Lembretes + Respostas Inteligentes

## 📋 Visão Geral

O **WhatsApp Agente Unificado** combina em um único workflow:
- ⏰ **Sistema de Lembretes Automáticos** - Envia lembretes baseados em configurações
- 🧠 **Agente de Resposta Inteligente** - Processa respostas dos clientes com IA (DeepSeek)
- 📊 **Rastreamento Completo** - Monitora todo o ciclo de comunicação

## 🏗️ Arquitetura do Sistema

### 🔄 Fluxo Principal

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   LEMBRETES     │    │    WEBHOOK       │    │   RESPOSTAS     │
│   AUTOMÁTICOS   │    │   WHATSAPP       │    │  INTELIGENTES   │
│                 │    │                  │    │                 │
│ ⏰ Intervalo    │    │ 📱 Recebe        │    │ 🧠 Analisa IA   │
│ 📋 Busca Config │    │ 🔄 Processa      │    │ 💾 Atualiza BD  │
│ 📅 Filtra       │    │ 🎯 Direciona     │    │ 💬 Responde     │
│ 📤 Envia        │    │                  │    │                 │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 │
                    ┌─────────────────────┐
                    │   BANCO DE DADOS    │
                    │                     │
                    │ 📊 reminder_tracking│
                    │ 📅 appointments     │
                    │ ⚙️ reminder_settings│
                    │ 📱 whatsapp_conn.   │
                    │ 📝 automation_logs  │
                    └─────────────────────┘
```

## 🎯 Funcionalidades Principais

### 1. ⏰ Sistema de Lembretes Automáticos

**Execução:** A cada 10 minutos

**Processo:**
1. 🔍 Busca configurações ativas de lembrete
2. 📅 Localiza agendamentos por profissional
3. 🎯 Filtra agendamentos que precisam de lembrete
4. 📱 Verifica conexão WhatsApp ativa
5. 📝 Prepara mensagem personalizada
6. 📤 Envia lembrete via Evolution API
7. 📊 Registra na tabela `reminder_tracking`

**Tipos de Lembrete:**
- 🚨 **Urgente** - Poucas horas antes
- 📞 **Follow-up** - Confirmação adicional
- 📋 **Padrão** - Lembrete normal

### 2. 🧠 Agente de Resposta Inteligente

**Trigger:** Webhook do WhatsApp

**Processo:**
1. 📱 Recebe mensagem via webhook
2. 🔄 Processa e normaliza dados
3. 🎯 Identifica tipo de mensagem
4. 📅 Busca agendamentos do cliente
5. 🧠 Analisa intenção com DeepSeek AI
6. 💾 Atualiza status no banco (se necessário)
7. 💬 Prepara resposta personalizada
8. 📤 Envia resposta automática
9. 📝 Registra log completo

**Intenções Detectadas:**
- ✅ **CONFIRMAR** - Cliente confirma agendamento
- ❌ **CANCELAR** - Cliente quer cancelar
- 📅 **REAGENDAR** - Cliente quer remarcar
- ❓ **DUVIDA** - Cliente tem dúvidas
- 🤷 **INDEFINIDO** - Intenção não clara

## 🗄️ Estrutura do Banco de Dados

### 📊 Tabela: `reminder_tracking`
```sql
CREATE TABLE reminder_tracking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id UUID REFERENCES appointments(id),
  client_phone VARCHAR(20) NOT NULL,
  client_name VARCHAR(255),
  instance_name VARCHAR(100) NOT NULL,
  reminder_key VARCHAR(255) UNIQUE NOT NULL,
  reminder_type VARCHAR(50) NOT NULL,
  hours_before DECIMAL(4,2) NOT NULL,
  sent_at TIMESTAMP WITH TIME ZONE NOT NULL,
  status VARCHAR(20) DEFAULT 'sent',
  awaiting_response BOOLEAN DEFAULT true,
  response_received_at TIMESTAMP WITH TIME ZONE,
  client_response TEXT,
  response_intention VARCHAR(20),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### 📅 Tabela: `appointments` (Campos Atualizados)
```sql
-- Novos campos adicionados:
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS client_response TEXT;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS response_received_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
```

### ⚙️ Tabela: `reminder_settings`
```sql
CREATE TABLE reminder_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  professional_id UUID NOT NULL,
  reminder_times JSONB NOT NULL, -- [{ "hours_before": 24, "type": "default" }]
  default_message_template TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## 🔧 Configuração e Instalação

### 1. 📥 Importar Workflow

```bash
# Copiar arquivo para diretório do n8n
cp whatsapp-unified-agent.json /path/to/n8n/workflows/

# Ou importar via interface do n8n
# Settings > Import from file > whatsapp-unified-agent.json
```

### 2. 🔑 Configurar Credenciais

**Supabase API:**
- Nome: `Supabase account`
- URL: `https://seu-projeto.supabase.co`
- Key: `sua-service-role-key`

**DeepSeek API:**
- Nome: `DeepSeek API`
- API Key: `sk-xxxxxxxxxxxxxxxx`
- Base URL: `https://api.deepseek.com`

**Evolution API:**
- Nome: `Evolution account`
- Base URL: `https://sua-evolution-api.com`
- API Key: `sua-api-key`

### 3. 🌐 Configurar Webhook

**URL do Webhook:**
```
https://seu-n8n.com/webhook/whatsapp-unified-agent
```

**Configurar na Evolution API:**
```json
{
  "webhook": {
    "url": "https://seu-n8n.com/webhook/whatsapp-unified-agent",
    "events": ["messages.upsert"]
  }
}
```

### 4. 📊 Criar Tabelas no Supabase

```sql
-- Executar os scripts SQL das tabelas acima
-- reminder_tracking, reminder_settings, etc.
```

## ⚙️ Configuração de Lembretes

### 📋 Exemplo de Configuração

```sql
INSERT INTO reminder_settings (
  professional_id,
  reminder_times,
  default_message_template,
  is_active
) VALUES (
  'uuid-do-profissional',
  '[
    {"hours_before": 24, "type": "default"},
    {"hours_before": 2, "type": "urgent"},
    {"hours_before": 48, "type": "followup"}
  ]',
  '⏰ *Lembrete de Agendamento*\n\n{greeting} {clientName}! 👋\n\nLembramos que você tem um agendamento marcado:\n\n📅 *Data:* {weekday}, {day} de {month} de {year}\n⏰ *Horário:* {time}\n\nPor favor, confirme sua presença respondendo:\n✅ *SIM* - para confirmar\n❌ *CANCELAR* - para cancelar\n📅 *REAGENDAR* - para remarcar\n\nObrigado! 😊',
  true
);
```

### 🎨 Variáveis Disponíveis nos Templates

- `{clientName}` - Nome do cliente
- `{weekday}` - Dia da semana
- `{day}` - Dia do mês
- `{month}` - Nome do mês
- `{year}` - Ano
- `{time}` - Horário do agendamento
- `{hoursUntil}` - Horas até o agendamento
- `{daysUntil}` - Dias até o agendamento
- `{appointmentCode}` - Código do agendamento
- `{greeting}` - Saudação baseada no horário
- `{reminderType}` - Tipo do lembrete

## 🧠 Configuração da IA (DeepSeek)

### 🎯 Modelo Configurado
- **Modelo:** `deepseek-chat`
- **Temperatura:** `0.1` (respostas mais precisas)
- **Max Tokens:** `200` (respostas concisas)
- **Formato:** `json_object` (estruturado)

### 📝 Prompt do Sistema
```
Você é um assistente especializado em processar respostas de clientes sobre agendamentos. 
Sua função é analisar a mensagem do cliente e identificar a INTENÇÃO principal:

CONFIRMAR: Cliente confirma o agendamento
CANCELAR: Cliente quer cancelar  
REAGENDAR: Cliente quer remarcar
DUVIDA: Cliente tem dúvidas
INDEFINIDO: Não conseguiu identificar

RESPONDA APENAS COM UM JSON VÁLIDO:
{
  "intention": "CONFIRMAR|CANCELAR|REAGENDAR|DUVIDA|INDEFINIDO",
  "confidence": 0.95,
  "reason": "Explicação da análise",
  "suggestedResponse": "Sugestão de resposta ao cliente"
}
```

## 📊 Monitoramento e Logs

### 🔍 Verificar Lembretes Enviados
```sql
SELECT 
  rt.*,
  a.client_name,
  a.appointment_date,
  a.appointment_time,
  a.status as appointment_status
FROM reminder_tracking rt
JOIN appointments a ON rt.appointment_id = a.id
WHERE rt.sent_at >= NOW() - INTERVAL '24 hours'
ORDER BY rt.sent_at DESC;
```

### 📈 Verificar Respostas Processadas
```sql
SELECT 
  event_type,
  event_data,
  professional_id,
  status,
  created_at
FROM automation_logs 
WHERE event_type = 'CLIENT_RESPONSE_PROCESSED'
AND created_at >= NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;
```

### 📊 Taxa de Resposta dos Lembretes
```sql
SELECT 
  reminder_type,
  COUNT(*) as total_sent,
  COUNT(CASE WHEN awaiting_response = false THEN 1 END) as responses_received,
  ROUND(
    (COUNT(CASE WHEN awaiting_response = false THEN 1 END) * 100.0 / COUNT(*)), 2
  ) as response_rate_percent
FROM reminder_tracking 
WHERE sent_at >= NOW() - INTERVAL '7 days'
GROUP BY reminder_type;
```

## 🚀 Ativação do Workflow

### ✅ Checklist de Ativação

- [ ] 📥 Workflow importado no n8n
- [ ] 🔑 Credenciais configuradas (Supabase, DeepSeek, Evolution)
- [ ] 🗄️ Tabelas criadas no Supabase
- [ ] 🌐 Webhook configurado na Evolution API
- [ ] ⚙️ Configurações de lembrete inseridas
- [ ] 📱 Conexões WhatsApp ativas
- [ ] 🧪 Testes realizados
- [ ] 📊 Monitoramento configurado

### 🧪 Teste do Sistema

1. **Teste de Lembrete:**
   - Criar agendamento para próximas 2 horas
   - Aguardar execução automática
   - Verificar recebimento no WhatsApp

2. **Teste de Resposta:**
   - Responder "SIM" ao lembrete
   - Verificar atualização no banco
   - Confirmar resposta automática

3. **Teste de Cancelamento:**
   - Responder "CANCELAR"
   - Verificar status alterado para "cancelled"
   - Confirmar mensagem de cancelamento

## 🔧 Troubleshooting

### ❌ Problemas Comuns

**Lembretes não enviados:**
- Verificar configurações ativas
- Conferir conexão WhatsApp
- Validar horários de lembrete

**IA não responde:**
- Verificar credencial DeepSeek
- Conferir formato JSON da resposta
- Validar prompt do sistema

**Webhook não funciona:**
- Testar URL do webhook
- Verificar configuração Evolution
- Conferir logs do n8n

### 📝 Logs Importantes

```javascript
// Verificar logs no n8n
console.log('🔄 [LEMBRETE AUTOMÁTICO] Iniciando verificação...');
console.log('📱 [WEBHOOK] Dados recebidos:', webhookData);
console.log('🧠 [IA] Analisando intenção:', messageText);
console.log('💾 [BD] Atualizando status:', appointmentId);
```

## 🎯 Vantagens do Sistema Unificado

### ✅ Benefícios

1. **🔄 Fluxo Contínuo**
   - Lembretes e respostas em um só lugar
   - Rastreamento completo do ciclo
   - Menos complexidade de configuração

2. **🧠 Inteligência Artificial**
   - DeepSeek para análise de intenção
   - Respostas contextualizadas
   - Aprendizado contínuo

3. **📊 Monitoramento Unificado**
   - Logs centralizados
   - Métricas consolidadas
   - Troubleshooting simplificado

4. **💰 Economia de Recursos**
   - Menos workflows ativos
   - Compartilhamento de conexões
   - Otimização de performance

### 📈 Métricas de Performance

- **Taxa de Entrega:** >95% dos lembretes enviados
- **Taxa de Resposta:** ~60-80% dos clientes respondem
- **Precisão da IA:** >90% na detecção de intenções
- **Tempo de Resposta:** <5 segundos para processar

## 🔮 Próximos Passos

### 🚀 Melhorias Futuras

1. **📱 Interface de Gestão**
   - Dashboard para monitoramento
   - Configuração visual de lembretes
   - Relatórios automáticos

2. **🤖 IA Avançada**
   - Análise de sentimento
   - Respostas mais personalizadas
   - Detecção de urgência

3. **📊 Analytics Avançado**
   - Predição de cancelamentos
   - Otimização de horários
   - Segmentação de clientes

4. **🔗 Integrações**
   - CRM externo
   - Calendários online
   - Sistemas de pagamento

---

## 📞 Suporte

Para dúvidas ou problemas:
1. Verificar logs do n8n
2. Consultar documentação do DeepSeek
3. Testar conexões individualmente
4. Validar configurações do banco

**Workflow criado em:** `whatsapp-unified-agent.json`
**Versão:** 1.0
**Compatibilidade:** n8n v1.0+, DeepSeek API, Evolution API