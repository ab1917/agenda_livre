# Configuração dos Webhooks do n8n - Agenda Livre

## 📋 Visão Geral

Este documento detalha a configuração dos webhooks do n8n para o sistema Agenda Livre, incluindo as URLs corretas e configurações de autenticação.

## 🔗 URLs dos Webhooks

### 1. Webhook de Confirmação do WhatsApp
- **URL:** `https://n8n.ab7digital.com.br/webhook/whatsapp/confirmation`
- **Método:** POST
- **Workflow:** WhatsApp Confirmation Workflow - Enhanced
- **Função:** Enviar mensagens de confirmação de agendamento via WhatsApp

### 2. Webhook de Gerenciamento do WhatsApp
- **URL:** `https://n8n.ab7digital.com.br/webhook/whatsapp/management`
- **Método:** POST
- **Workflow:** WhatsApp Management Workflow - Cancel & Reschedule
- **Função:** Processar cancelamentos e reagendamentos via WhatsApp

## 🔐 Configuração de Autenticação

### Chave de API Atual
```
ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd
```

### Configuração no n8n
1. **Credencial:** Header Auth account
2. **Nome do Cabeçalho:** `apikey`
3. **Valor:** `ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd`

## 📊 Estrutura dos Workflows

### Webhook de Confirmação
```json
{
  "path": "whatsapp/confirmation",
  "authentication": "headerAuth",
  "credentials": {
    "httpHeaderAuth": {
      "id": "MZejFtOVZXlCvjoF",
      "name": "Header Auth account"
    }
  }
}
```

### Webhook de Gerenciamento
```json
{
  "path": "whatsapp/management",
  "authentication": "headerAuth",
  "credentials": {
    "httpHeaderAuth": {
      "id": "webhook-auth",
      "name": "Webhook Auth"
    }
  }
}
```

## 📝 Payloads Esperados

### Para Confirmação de Agendamento
```json
{
  "appointment_id": "123",
  "professional_id": "456",
  "client_phone": "5511999999999"
}
```

### Para Gerenciamento (Cancelamento)
```json
{
  "appointment_id": "123",
  "action": "cancel",
  "client_phone": "5511999999999"
}
```

### Para Gerenciamento (Reagendamento)
```json
{
  "appointment_id": "123",
  "action": "reschedule",
  "client_phone": "5511999999999",
  "new_date": "2024-01-15",
  "new_time": "14:30"
}
```

## 🔧 Configuração das Credenciais

### 1. Criar Credencial de Autenticação
1. Acesse o painel do n8n
2. Vá em **Credentials**
3. Clique em **Add Credential**
4. Selecione **HTTP Header Auth**
5. Configure:
   - **Name:** Header Auth account
   - **Header Name:** apikey
   - **Header Value:** `ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd`

### 2. Aplicar nos Webhooks
1. Abra o workflow desejado
2. Clique no nó do webhook
3. Em **Authentication**, selecione "Header Auth"
4. Em **Credentials**, selecione a credencial criada

## 🧪 Teste dos Webhooks

### Teste de Confirmação
```bash
curl -X POST https://n8n.ab7digital.com.br/webhook/whatsapp/confirmation \
  -H "Content-Type: application/json" \
  -H "apikey: ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd" \
  -d '{
    "appointment_id": "123",
    "professional_id": "456",
    "client_phone": "5511999999999"
  }'
```

### Teste de Cancelamento
```bash
curl -X POST https://n8n.ab7digital.com.br/webhook/whatsapp/management \
  -H "Content-Type: application/json" \
  -H "apikey: ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd" \
  -d '{
    "appointment_id": "123",
    "action": "cancel",
    "client_phone": "5511999999999"
  }'
```

## 🔍 Verificação de Status

### Verificar se o Webhook está Ativo
```bash
curl -X GET https://n8n.ab7digital.com.br/webhook/whatsapp/confirmation
```

**Resposta Esperada:**
```json
{
  "code": 404,
  "message": "This webhook is not registered for GET requests. Did you mean to make a POST request?"
}
```

Esta resposta confirma que o webhook está ativo e configurado corretamente para requisições POST.

## 🚨 Troubleshooting

### Erro 401 - Unauthorized
- Verificar se a chave de API está correta
- Confirmar se o cabeçalho `apikey` está sendo enviado
- Validar se a credencial está configurada no workflow

### Erro 404 - Not Found
- Verificar se a URL do webhook está correta
- Confirmar se o workflow está ativo no n8n
- Validar se o path do webhook está configurado corretamente

### Erro 500 - Internal Server Error
- Verificar logs do n8n
- Confirmar se as credenciais do Supabase estão configuradas
- Validar se as tabelas do banco de dados existem

## 📋 Checklist de Configuração

- [ ] Credencial "Header Auth account" criada no n8n
- [ ] Chave de API configurada: `ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd`
- [ ] Webhook de confirmação configurado com autenticação
- [ ] Webhook de gerenciamento configurado com autenticação
- [ ] Workflows ativos no n8n
- [ ] Credenciais do Supabase configuradas
- [ ] Credenciais da Evolution API configuradas
- [ ] Testes de webhook realizados com sucesso

## 🔄 Integração com Supabase Edge Functions

As Edge Functions do Supabase devem usar estas URLs para chamar os webhooks:

```typescript
// Configuração no arquivo _shared/config.ts
export const N8N_CONFIG = {
  WEBHOOK_URL: 'https://n8n.ab7digital.com.br/webhook/whatsapp/confirmation',
  MANAGEMENT_URL: 'https://n8n.ab7digital.com.br/webhook/whatsapp/management',
  API_KEY: 'ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd'
};

// Headers para autenticação
export const N8N_HEADERS = {
  'Content-Type': 'application/json',
  'apikey': N8N_CONFIG.API_KEY
};
```

## 📞 Suporte

Para problemas com a configuração dos webhooks:
1. Verificar logs do n8n
2. Testar webhooks individualmente
3. Validar configurações de credenciais
4. Consultar documentação da Evolution API

---

**Última atualização:** $(date)
**Versão:** 1.0
**Responsável:** Sistema Agenda Livre