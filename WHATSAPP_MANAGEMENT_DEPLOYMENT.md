# Implantação do Sistema de Gerenciamento WhatsApp

## 📋 Visão Geral

Este documento detalha como implantar e configurar o sistema completo de gerenciamento do WhatsApp para o Agenda Livre, incluindo as funções Edge do Supabase e os webhooks do n8n.

## 🚀 Funções Edge Criadas

### 1. Função de Confirmação
- **Arquivo:** `/supabase/functions/send-whatsapp/index.ts`
- **URL:** `https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/send-whatsapp`
- **Função:** Enviar mensagens de confirmação de agendamento
- **Status:** ✅ Já implantada e funcionando

### 2. Função de Gerenciamento (NOVA)
- **Arquivo:** `/supabase/functions/whatsapp-management/index.ts`
- **URL:** `https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/whatsapp-management`
- **Função:** Processar cancelamentos e reagendamentos
- **Status:** ⏳ Precisa ser implantada

## 🔧 Comandos de Implantação

### Pré-requisitos
```bash
# Instalar Supabase CLI (se não estiver instalado)
curl -sSfL https://supabase.com/docs/guides/cli | sh

# Fazer login no Supabase
supabase login

# Conectar ao projeto
supabase link --project-ref oujlbmfqsgwsxddgualz
```

### Implantar Função de Gerenciamento
```bash
# Navegar para o diretório do projeto
cd /www/wwwroot/agenda_livre

# Implantar a nova função
supabase functions deploy whatsapp-management

# Verificar se foi implantada com sucesso
supabase functions list
```

### Implantar Todas as Funções
```bash
# Implantar todas as funções de uma vez
supabase functions deploy
```

## 🔐 Configuração de Variáveis de Ambiente

### No Supabase Dashboard
1. Acesse: https://supabase.com/dashboard/project/oujlbmfqsgwsxddgualz/settings/functions
2. Configure as seguintes variáveis:

```bash
# URLs dos webhooks n8n
N8N_WEBHOOK_URL=https://n8n.ab7digital.com.br/webhook/whatsapp/confirmation
N8N_MANAGEMENT_URL=https://n8n.ab7digital.com.br/webhook/whatsapp/management

# Chave de API do n8n
N8N_API_KEY=ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd

# URLs e chaves do Supabase (já configuradas)
SUPABASE_URL=https://oujlbmfqsgwsxddgualz.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18
SUPABASE_SERVICE_ROLE_KEY=[chave_service_role]
```

### Via CLI (Alternativo)
```bash
# Configurar variáveis via CLI
supabase secrets set N8N_MANAGEMENT_URL=https://n8n.ab7digital.com.br/webhook/whatsapp/management
supabase secrets set N8N_API_KEY=ae7da0f230c79facd5a24a52343d9b81ae6450d1049834e658c5aa91b535eadd
```

## 📊 Estrutura dos Webhooks n8n

### Webhook de Confirmação
- **URL:** `https://n8n.ab7digital.com.br/webhook/whatsapp/confirmation`
- **Método:** POST
- **Autenticação:** Header `apikey`
- **Status:** ✅ Configurado e funcionando

### Webhook de Gerenciamento
- **URL:** `https://n8n.ab7digital.com.br/webhook/whatsapp/management`
- **Método:** POST
- **Autenticação:** Header `apikey`
- **Status:** ✅ Configurado e funcionando

## 🧪 Testes Após Implantação

### Teste da Função de Confirmação
```bash
node test-whatsapp-integration.js
```

### Teste da Função de Gerenciamento
```bash
node test-whatsapp-management.js
```

### Teste Manual via cURL

#### Teste de Cancelamento
```bash
curl -X POST https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/whatsapp-management \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18" \
  -d '{
    "appointment_id": "123",
    "action": "cancel",
    "client_phone": "11999999999"
  }'
```

#### Teste de Reagendamento
```bash
curl -X POST https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/whatsapp-management \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im91amxibWZxc2d3c3hkZGd1YWx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEwNzUyNzMsImV4cCI6MjA2NjY1MTI3M30.4JZeJ0k2BhxCZhvzD3KU2jnR8b51KiYEdZHRWE10t18" \
  -d '{
    "appointment_id": "123",
    "action": "reschedule",
    "client_phone": "11999999999",
    "new_date": "2024-01-15",
    "new_time": "14:30"
  }'
```

## 🔄 Fluxo Completo do Sistema

### 1. Confirmação de Agendamento
```
Frontend → send-whatsapp → n8n/confirmation → Evolution API → WhatsApp
```

### 2. Cancelamento
```
Frontend → whatsapp-management → n8n/management → Supabase → WhatsApp
```

### 3. Reagendamento
```
Frontend → whatsapp-management → n8n/management → Supabase → WhatsApp
```

## 📁 Arquivos Criados/Atualizados

### Funções Edge
- ✅ `/supabase/functions/send-whatsapp/index.ts` (atualizada)
- 🆕 `/supabase/functions/whatsapp-management/index.ts` (nova)
- ✅ `/supabase/functions/_shared/config.ts` (atualizada)
- ✅ `/supabase/functions/_shared/cors.ts` (existente)

### Scripts de Teste
- ✅ `test-whatsapp-integration.js` (atualizado)
- 🆕 `test-whatsapp-management.js` (novo)

### Documentação
- 🆕 `N8N_WEBHOOK_CONFIGURATION.md` (nova)
- 🆕 `WHATSAPP_MANAGEMENT_DEPLOYMENT.md` (este arquivo)
- ✅ `N8N_API_KEY_SETUP.md` (existente)
- ✅ `WHATSAPP_INTEGRATION_README.md` (existente)

### Workflows n8n
- ✅ `n8n/whatsapp-confirmation-workflow.json` (existente)
- ✅ `n8n/whatsapp-management-workflow.json` (existente)

## ⚠️ Próximos Passos Obrigatórios

1. **Implantar a função de gerenciamento:**
   ```bash
   supabase functions deploy whatsapp-management
   ```

2. **Configurar variáveis de ambiente no Supabase**

3. **Testar as funções após implantação**

4. **Verificar se os workflows n8n estão ativos**

5. **Configurar credenciais no n8n com a chave correta**

## 🔍 Verificação de Status

### Verificar Funções Implantadas
```bash
supabase functions list
```

### Verificar Logs das Funções
```bash
# Logs da função de confirmação
supabase functions logs send-whatsapp

# Logs da função de gerenciamento
supabase functions logs whatsapp-management
```

### Verificar Webhooks n8n
```bash
# Teste de conectividade
curl -X GET https://n8n.ab7digital.com.br/webhook/whatsapp/confirmation
curl -X GET https://n8n.ab7digital.com.br/webhook/whatsapp/management
```

## 🚨 Troubleshooting

### Erro 404 - Function Not Found
- Verificar se a função foi implantada: `supabase functions list`
- Reimplantar se necessário: `supabase functions deploy whatsapp-management`

### Erro 401 - Unauthorized
- Verificar chave anônima do Supabase
- Verificar configuração de autenticação da função

### Erro 500 - Internal Server Error
- Verificar logs da função: `supabase functions logs whatsapp-management`
- Verificar variáveis de ambiente
- Verificar conectividade com n8n

---

**Última atualização:** $(date)
**Status:** Aguardando implantação da função whatsapp-management
**Responsável:** Sistema Agenda Livre