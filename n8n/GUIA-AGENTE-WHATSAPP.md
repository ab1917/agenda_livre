# 🤖 Guia do Agente WhatsApp - Processamento Automático de Respostas

## 📋 Visão Geral

Este sistema permite que o cliente responda às mensagens de lembrete do WhatsApp com comandos simples para confirmar, cancelar ou reagendar seus agendamentos automaticamente.

### ✅ Comandos Suportados

- **✅ SIM** - Confirma o agendamento
- **❌ CANCELAR** - Cancela o agendamento  
- **📅 REAGENDAR** - Solicita reagendamento

## 🔧 Arquivos Criados

### 1. `whatsapp-agent-response-processor.json`
**Função**: Processador principal que analisa as respostas dos clientes

**Webhook**: `https://n8n.ab7digital.com.br/webhook/whatsapp/agent-response`

**Funcionalidades**:
- ✅ Análise inteligente de mensagens recebidas
- 🔍 Identificação automática de intenções (confirmar/cancelar/reagendar)
- 📋 Busca e validação de agendamentos
- 🔄 Atualização automática do status
- 📱 Envio de mensagem de confirmação
- 📊 Registro de logs detalhados

### 2. `whatsapp-agent-webhook-config.json`
**Função**: Configuração do webhook para receber mensagens do Evolution API

**Webhook**: `https://n8n.ab7digital.com.br/webhook/whatsapp-connection`

**Funcionalidades**:
- 📨 Recebe eventos `MESSAGES_UPSERT` do Evolution API
- 🔍 Filtra apenas mensagens de texto recebidas
- ➡️ Encaminha para o processador do agente

## 🚀 Como Implementar

### Passo 1: Importar os Workflows no n8n

1. **Acesse o n8n**: https://n8n.ab7digital.com.br
2. **Importe o processador**:
   - Vá em "Workflows" → "Import from File"
   - Selecione `whatsapp-agent-response-processor.json`
   - Clique em "Import"

3. **Importe a configuração do webhook**:
   - Repita o processo para `whatsapp-agent-webhook-config.json`

### Passo 2: Configurar Credenciais

Verifique se as seguintes credenciais estão configuradas:

- **Supabase API** (`FoKUnJjgTA6qUcn7`)
- **Header Auth** (`vgxZkH6YEV1diBI3`)

### Passo 3: Ativar os Workflows

1. **Ative o processador**:
   - Abra "WhatsApp Agent - Processador de Respostas"
   - Clique no botão "Active" no canto superior direito

2. **Ative a configuração do webhook**:
   - Abra "WhatsApp Agent - Configuração de Webhook"
   - Clique no botão "Active"

### Passo 4: Configurar Evolution API

O webhook `https://n8n.ab7digital.com.br/webhook/whatsapp-connection` já deve estar configurado no Evolution API para receber eventos `MESSAGES_UPSERT`.

## 🔄 Fluxo de Funcionamento

### 1. Cliente Recebe Lembrete
```
🔔 Lembrete de Agendamento

📅 Data: 15/01/2024
⏰ Horário: 14:30
💼 Serviço: Consulta

✅ Responda SIM para confirmar
❌ Responda CANCELAR para cancelar
📅 Responda REAGENDAR para remarcar
```

### 2. Cliente Responde
```
Cliente: "SIM"
```

### 3. Sistema Processa
- 📨 Evolution API envia webhook para n8n
- 🔍 Sistema identifica a intenção (confirmação)
- 📋 Busca o agendamento do cliente
- ✅ Atualiza status para "confirmed"
- 📱 Envia mensagem de confirmação

### 4. Cliente Recebe Confirmação
```
✅ Agendamento Confirmado!

Obrigado por confirmar seu agendamento:
📅 Data: 15/01/2024
⏰ Horário: 14:30
💼 Serviço: Consulta

Aguardamos você! 😊

📱 Em caso de dúvidas, entre em contato conosco.
```

## 🎯 Palavras-Chave Reconhecidas

### ✅ Confirmação
- `sim`, `confirmo`, `ok`, `confirmar`, `yes`, `aceito`, `certo`, `✅`

### ❌ Cancelamento
- `não`, `nao`, `cancelar`, `cancel`, `no`, `recusar`, `desmarcar`, `❌`

### 📅 Reagendamento
- `reagendar`, `remarcar`, `mudar`, `trocar`, `alterar`, `outro dia`, `outra data`, `📅`

## 📊 Status dos Agendamentos

| Ação do Cliente | Status Anterior | Novo Status | Descrição |
|-----------------|----------------|-------------|------------|
| ✅ SIM | `pending` | `confirmed` | Agendamento confirmado |
| ❌ CANCELAR | `pending` | `cancelled` | Agendamento cancelado |
| 📅 REAGENDAR | `pending` | `rescheduling_requested` | Solicitação de reagendamento |

## 🔍 Logs e Monitoramento

### Tabela `automation_logs`
Todos os processamentos são registrados com:
- `event_type`: "whatsapp_response"
- `metadata`: Detalhes da resposta e ação processada
- `status`: "success" ou "error"

### Campos Atualizados na Tabela `appointments`
- `status`: Novo status do agendamento
- `client_confirmed`: `true` se confirmado
- `client_response_at`: Data/hora da resposta
- `client_response_message`: Mensagem original do cliente
- `updated_at`: Data/hora da atualização

## 🛠️ Troubleshooting

### Problema: Cliente não recebe resposta automática

**Verificações**:
1. ✅ Workflows estão ativos?
2. ✅ Credenciais do Supabase configuradas?
3. ✅ Conexão WhatsApp ativa na tabela `whatsapp_connection`?
4. ✅ Evolution API enviando webhooks?

### Problema: Resposta não é reconhecida

**Soluções**:
1. 📝 Verificar se a palavra-chave está na lista de reconhecimento
2. 🔍 Adicionar novas palavras-chave no nó "Processar Mensagem Recebida"
3. 📊 Verificar logs na tabela `automation_logs`

### Problema: Agendamento não é encontrado

**Verificações**:
1. 📞 Número de telefone está correto na tabela `appointments`?
2. 📅 Agendamento está com status válido (`pending`, `confirmed`, `pending_confirmation`)?
3. ⏰ Agendamento não está muito antigo (mais de 24h no passado)?

## 🔐 Segurança

- 🔒 Webhooks protegidos por autenticação de header
- 🛡️ Validação rigorosa de dados de entrada
- 📝 Logs detalhados para auditoria
- 🚫 Mensagens do próprio sistema são ignoradas

## 📈 Melhorias Futuras

- 🤖 IA para melhor compreensão de linguagem natural
- 📅 Interface para reagendamento direto via WhatsApp
- 📊 Dashboard de métricas de resposta
- 🔔 Notificações para profissionais sobre ações dos clientes
- 🌐 Suporte a múltiplos idiomas

## 📞 Suporte

Para dúvidas ou problemas:
1. 📊 Verificar logs na tabela `automation_logs`
2. 🔍 Analisar execuções dos workflows no n8n
3. 📱 Testar manualmente enviando mensagens de teste

---

**✅ Sistema pronto para uso!** 

Após seguir este guia, seus clientes poderão confirmar, cancelar ou solicitar reagendamento de seus agendamentos simplesmente respondendo às mensagens de lembrete do WhatsApp.