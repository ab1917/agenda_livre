# 🤖 Sistema de Agente WhatsApp - Agenda Livre

## 🎯 Objetivo

Sistema inteligente que permite aos clientes responderem automaticamente às mensagens de lembrete do WhatsApp para **confirmar**, **cancelar** ou **reagendar** seus agendamentos.

## ✨ Funcionalidades

### 🔄 Processamento Automático
- ✅ **Confirmação**: Cliente responde "SIM" → Status muda para `confirmed`
- ❌ **Cancelamento**: Cliente responde "CANCELAR" → Status muda para `cancelled`
- 📅 **Reagendamento**: Cliente responde "REAGENDAR" → Status muda para `rescheduling_requested`

### 🧠 Inteligência Artificial
- 🔍 Reconhecimento inteligente de palavras-chave
- 📱 Análise de contexto da mensagem
- 🎯 Identificação automática de intenções
- 🛡️ Validação de segurança (ignora mensagens do próprio sistema)

### 📊 Monitoramento Completo
- 📝 Logs detalhados de todas as interações
- 🔍 Rastreamento de confiança na identificação
- 📈 Métricas de resposta dos clientes
- 🚨 Alertas de erros e falhas

## 📁 Arquivos do Sistema

### 1. 🤖 Processador Principal
**Arquivo**: `whatsapp-agent-response-processor.json`
- **Webhook**: `https://n8n.ab7digital.com.br/webhook/whatsapp/agent-response`
- **Função**: Processa respostas dos clientes e atualiza agendamentos

### 2. 🔗 Configuração do Webhook
**Arquivo**: `whatsapp-agent-webhook-config.json`
- **Webhook**: `https://n8n.ab7digital.com.br/webhook/whatsapp-connection`
- **Função**: Recebe eventos do Evolution API e filtra mensagens

### 3. 🧪 Sistema de Testes
**Arquivo**: `test-whatsapp-agent.json`
- **Webhook**: `https://n8n.ab7digital.com.br/webhook/test/whatsapp-agent`
- **Função**: Permite testar o sistema sem enviar mensagens reais

### 4. 📚 Documentação
- **`GUIA-AGENTE-WHATSAPP.md`**: Guia completo de implementação
- **`README-AGENTE-WHATSAPP.md`**: Este arquivo (resumo executivo)

## 🚀 Como Usar

### Para Administradores

1. **Importar Workflows**:
   ```bash
   # Acesse https://n8n.ab7digital.com.br
   # Importe os 3 arquivos JSON
   # Ative os workflows
   ```

2. **Verificar Configurações**:
   - ✅ Credenciais do Supabase configuradas
   - ✅ Evolution API enviando webhooks
   - ✅ Conexões WhatsApp ativas

3. **Testar Sistema**:
   ```bash
   # Use o webhook de teste
   POST https://n8n.ab7digital.com.br/webhook/test/whatsapp-agent
   {
     "phone": "5511999999999",
     "message": "SIM",
     "instance": "agenda_livre"
   }
   ```

### Para Clientes

1. **Receber Lembrete**:
   ```
   🔔 Lembrete de Agendamento
   
   📅 Data: 15/01/2024
   ⏰ Horário: 14:30
   💼 Serviço: Consulta
   
   ✅ Responda SIM para confirmar
   ❌ Responda CANCELAR para cancelar
   📅 Responda REAGENDAR para remarcar
   ```

2. **Responder com Comando**:
   - `SIM` ou `CONFIRMO` → Confirma agendamento
   - `CANCELAR` ou `NÃO` → Cancela agendamento
   - `REAGENDAR` ou `REMARCAR` → Solicita reagendamento

3. **Receber Confirmação**:
   ```
   ✅ Agendamento Confirmado!
   
   Obrigado por confirmar seu agendamento:
   📅 Data: 15/01/2024
   ⏰ Horário: 14:30
   💼 Serviço: Consulta
   
   Aguardamos você! 😊
   ```

## 🔧 Configuração Técnica

### Webhooks Necessários

1. **Evolution API → n8n**:
   ```
   URL: https://n8n.ab7digital.com.br/webhook/whatsapp-connection
   Eventos: MESSAGES_UPSERT
   Método: POST
   ```

2. **Processador do Agente**:
   ```
   URL: https://n8n.ab7digital.com.br/webhook/whatsapp/agent-response
   Autenticação: Bearer Token
   Método: POST
   ```

### Tabelas do Banco de Dados

- **`appointments`**: Agendamentos (status atualizado automaticamente)
- **`whatsapp_connection`**: Conexões ativas do WhatsApp
- **`automation_logs`**: Logs de todas as operações

## 📊 Palavras-Chave Reconhecidas

### ✅ Confirmação
```
sim, confirmo, ok, confirmar, yes, aceito, certo, ✅
```

### ❌ Cancelamento
```
não, nao, cancelar, cancel, no, recusar, desmarcar, ❌
```

### 📅 Reagendamento
```
reagendar, remarcar, mudar, trocar, alterar, outro dia, outra data, 📅
```

## 🔍 Monitoramento

### Logs no Banco
```sql
SELECT * FROM automation_logs 
WHERE event_type = 'whatsapp_response' 
ORDER BY created_at DESC;
```

### Métricas de Resposta
```sql
SELECT 
  JSON_EXTRACT(metadata, '$.action') as acao,
  COUNT(*) as total
FROM automation_logs 
WHERE event_type = 'whatsapp_response'
GROUP BY JSON_EXTRACT(metadata, '$.action');
```

## 🛠️ Troubleshooting

### ❌ Cliente não recebe resposta
1. Verificar se workflows estão ativos
2. Verificar conexão WhatsApp na tabela `whatsapp_connection`
3. Verificar logs na tabela `automation_logs`

### ❌ Resposta não é reconhecida
1. Verificar se palavra-chave está na lista
2. Adicionar novas palavras no código do processador
3. Verificar confiança da identificação nos logs

### ❌ Agendamento não encontrado
1. Verificar número de telefone na tabela `appointments`
2. Verificar se agendamento não está muito antigo
3. Verificar status do agendamento (deve ser `pending` ou similar)

## 📈 Benefícios

### Para o Negócio
- 🚀 **Automação completa** do processo de confirmação
- 📉 **Redução de no-shows** com confirmações automáticas
- ⏰ **Economia de tempo** da equipe
- 📊 **Métricas precisas** de engajamento

### Para os Clientes
- 🎯 **Simplicidade** - apenas uma palavra para responder
- ⚡ **Rapidez** - resposta instantânea do sistema
- 🔄 **Flexibilidade** - pode confirmar, cancelar ou reagendar
- 📱 **Conveniência** - tudo pelo WhatsApp

## 🔐 Segurança

- 🔒 **Autenticação** em todos os webhooks
- 🛡️ **Validação rigorosa** de dados de entrada
- 🚫 **Filtros de segurança** (ignora mensagens próprias)
- 📝 **Auditoria completa** com logs detalhados

## 🎯 Próximos Passos

1. **Implementar** seguindo o `GUIA-AGENTE-WHATSAPP.md`
2. **Testar** usando o workflow de teste
3. **Monitorar** logs e métricas
4. **Ajustar** palavras-chave conforme necessário
5. **Expandir** funcionalidades baseado no feedback

---

**🎉 Sistema pronto para revolucionar a experiência de agendamento dos seus clientes!**

*Desenvolvido para Agenda Livre - Sistema de Agendamentos Inteligente*