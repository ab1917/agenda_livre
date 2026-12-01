# Guia de Implementação dos Workflows n8n para WhatsApp

Este guia explica como importar e configurar os workflows do n8n para a integração do WhatsApp com o Agenda Livre.

## Visão Geral dos Workflows

Foram criados três workflows principais para a integração do WhatsApp:

1. **WhatsApp - Gerenciamento de Conexão**: Gerencia a conexão do WhatsApp com a Evolution API, processando QR codes e atualizações de status.
2. **WhatsApp - Envio de Confirmação de Agendamento**: Envia mensagens de confirmação para clientes após a criação de um agendamento.
3. **WhatsApp - Envio de Lembrete de Agendamento**: Envia lembretes para clientes antes da data do agendamento.

## Pré-requisitos

- n8n instalado e configurado em `n8n.ab7digital.com.br`
- Evolution API instalada e configurada em `evo.ab7digital.com.br`
- Supabase configurado com as tabelas necessárias
- Acesso administrativo ao n8n

## Importação dos Workflows

### 1. Acessar o n8n

Acesse o painel de administração do n8n em `https://n8n.ab7digital.com.br/`.

### 2. Importar os Workflows

Para cada workflow:

1. No painel do n8n, clique em "Workflows" no menu lateral
2. Clique no botão "Import from File"
3. Selecione o arquivo JSON correspondente ao workflow:
   - `whatsapp-connection-workflow.json`
   - `whatsapp-confirmation-workflow.json`
   - `whatsapp-reminder-workflow.json`
4. Clique em "Import"

### 3. Configurar Credenciais

Cada workflow requer credenciais para acessar serviços externos. Configure as seguintes credenciais:

#### Supabase API

1. No n8n, vá para "Settings" > "Credentials"
2. Clique em "Create New"
3. Selecione "Supabase API"
4. Preencha:
   - **Name**: Supabase account
   - **API Key**: Sua chave de serviço do Supabase
   - **Supabase URL**: URL do seu projeto Supabase

#### Evolution API (HTTP Header Auth)

1. No n8n, vá para "Settings" > "Credentials"
2. Clique em "Create New"
3. Selecione "HTTP Header Auth"
4. Preencha:
   - **Name**: Evolution API
   - **Name**: apikey
   - **Value**: Sua chave API da Evolution API

#### SMTP (para envio de emails)

1. No n8n, vá para "Settings" > "Credentials"
2. Clique em "Create New"
3. Selecione "SMTP"
4. Preencha com os dados do seu servidor SMTP

### 4. Configurar Variáveis de Ambiente

Configure as seguintes variáveis de ambiente no n8n:

1. No n8n, vá para "Settings" > "Variables"
2. Adicione as seguintes variáveis:
   - `EVOLUTION_API_URL`: URL da Evolution API (ex: https://evo.ab7digital.com.br)
   - `ADMIN_EMAIL`: Email do administrador para receber notificações
   - `IMGBB_API_KEY`: Chave API do ImgBB para armazenar QR codes
   - `REMINDER_WORKFLOW_ID`: ID do workflow de lembretes (preencha após criar os workflows)

## Configuração dos Workflows

### Workflow de Gerenciamento de Conexão

1. Abra o workflow "WhatsApp - Gerenciamento de Conexão"
2. Verifique se todas as credenciais estão corretamente associadas
3. Ative o workflow clicando no botão "Active" no canto superior direito

### Workflow de Envio de Confirmação

1. Abra o workflow "WhatsApp - Envio de Confirmação de Agendamento"
2. Verifique se todas as credenciais estão corretamente associadas
3. No nó "Webhook", copie a URL gerada
4. Ative o workflow clicando no botão "Active" no canto superior direito

### Workflow de Envio de Lembrete

1. Abra o workflow "WhatsApp - Envio de Lembrete de Agendamento"
2. Verifique se todas as credenciais estão corretamente associadas
3. No nó "Webhook", copie a URL gerada
4. Ative o workflow clicando no botão "Active" no canto superior direito
5. Anote o ID deste workflow e atualize a variável `REMINDER_WORKFLOW_ID` nas variáveis de ambiente

## Configuração do Webhook na Evolution API

Configure o webhook na Evolution API para enviar eventos de mensagens recebidas para o n8n:

```bash
curl -X POST \
  "https://evo.ab7digital.com.br/webhook/set" \
  -H "Content-Type: application/json" \
  -H "apikey: SUA_CHAVE_API_EVOLUTION" \
  -d '{
    "instanceName": "agenda_livre",
    "url": "https://n8n.ab7digital.com.br/webhook/evolution-api/message-received",
    "events": ["messages.upsert"]
  }'
```

## Configuração da Função Edge do Supabase

Atualize a função Edge `send-whatsapp` no Supabase para apontar para o webhook de confirmação do n8n:

```typescript
// Trecho da função Edge send-whatsapp
const n8nWebhookUrl = Deno.env.get('N8N_WEBHOOK_URL') || 'https://n8n.ab7digital.com.br/webhook/appointment/confirmation';

// Enviar dados para o n8n
const n8nResponse = await fetch(n8nWebhookUrl, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${Deno.env.get('N8N_API_KEY') || ''}`
  },
  body: JSON.stringify({ appointment: appointmentData })
});
```

## Teste dos Workflows

### Teste do Workflow de Conexão

1. Acesse a página de conexão do WhatsApp no painel administrativo
2. Gere um QR code e escaneie com o WhatsApp
3. Verifique se o status é atualizado para "Conectado" no Supabase

### Teste do Workflow de Confirmação

1. Crie um novo agendamento no sistema
2. Verifique se a mensagem de confirmação é enviada para o WhatsApp do cliente
3. Verifique se o log é registrado no Supabase

### Teste do Workflow de Lembrete

1. Crie um agendamento para uma data futura
2. Utilize a execução manual do workflow para testar o envio do lembrete
3. Verifique se a mensagem de lembrete é enviada para o WhatsApp do cliente
4. Verifique se o log é registrado no Supabase

## Solução de Problemas

### Mensagens não são enviadas

- Verifique se o WhatsApp está conectado na Evolution API
- Verifique se as credenciais estão configuradas corretamente
- Verifique os logs de execução do workflow no n8n

### Erros nos workflows

- Verifique os logs de execução no n8n
- Verifique se todas as variáveis de ambiente estão configuradas
- Verifique se as tabelas no Supabase estão criadas corretamente

### Problemas de conexão do WhatsApp

- Regenere o QR code e tente conectar novamente
- Verifique se o smartphone com o WhatsApp está com internet estável
- Verifique os logs da Evolution API para identificar possíveis erros

## Próximos Passos

Após configurar os workflows básicos, você pode:

1. Implementar um workflow para processar respostas dos clientes
2. Criar dashboards para monitorar o status de envio de mensagens
3. Implementar integrações com outros sistemas, como pagamentos online
