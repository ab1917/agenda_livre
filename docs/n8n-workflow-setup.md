# Configuração do Workflow no n8n para Agenda Livre

Este guia explica como configurar o workflow no n8n para integração com a Evolution API e o Supabase para envio de mensagens de confirmação e lembretes de agendamento.

## Pré-requisitos

- n8n instalado e configurado em `n8n.ab7digital.com.br`
- Evolution API instalada e configurada em `evo.ab7digital.com.br`
- Acesso ao Supabase com as tabelas necessárias criadas

## Visão Geral do Workflow

O workflow consiste em três partes principais:
1. **Webhook de Recebimento**: Recebe os dados do agendamento
2. **Envio de Confirmação**: Processa e envia a mensagem de confirmação via WhatsApp
3. **Agendamento de Lembrete**: Agenda o envio de lembrete para 1 dia antes do agendamento

## Configuração Passo a Passo

### 1. Criar um Novo Workflow

1. Acesse o n8n em `https://n8n.ab7digital.com.br/`
2. Clique em "Create new workflow"
3. Nomeie o workflow como "Agenda Livre - Confirmação de Agendamento"

### 2. Configurar o Webhook de Entrada

1. Adicione um nó "Webhook" como trigger
2. Configure o webhook:
   - **Authentication**: None (ou Basic/Header se preferir)
   - **HTTP Method**: POST
   - **Path**: `/agenda-livre/appointment-confirmation`
   - **Response Mode**: Last Node
3. Salve o nó e copie a URL gerada (será usada na função Edge do Supabase)

### 3. Configurar a Conexão com o Supabase

1. Adicione um nó "Supabase"
2. Crie uma nova credencial:
   - **API Key**: Sua chave de serviço do Supabase
   - **Project URL**: URL do seu projeto Supabase
3. Configure o nó para atualizar o registro de log:
   - **Operation**: Update
   - **Table**: automation_logs
   - **Update Key**: id
   - **Data to Update**: 
     ```json
     {
       "status": "processing",
       "updated_at": "={{ $now() }}"
     }
     ```
   - **Additional Fields**: 
     ```json
     {
       "id": "={{ $json.log_id }}"
     }
     ```

### 4. Configurar o Envio para Evolution API

1. Adicione um nó "HTTP Request"
2. Configure o nó:
   - **Method**: POST
   - **URL**: `https://evo.ab7digital.com.br/message/sendText/default`
   - **Headers**: 
     ```json
     {
       "Content-Type": "application/json",
       "apikey": "SUA_CHAVE_API_EVOLUTION"
     }
     ```
   - **Body**: 
     ```json
     {
       "number": "={{ $json.client_phone.replace(/\\D/g, '') }}",
       "options": {
         "delay": 1200
       },
       "textMessage": {
         "text": "=== Agenda Livre - Confirmação de Agendamento ===\n\nOlá {{ $json.client_name }}!\n\nSeu agendamento foi confirmado com sucesso.\n\n*Detalhes do Agendamento:*\n📅 *Data:* {{ $json.appointment_date }}\n🕒 *Horário:* {{ $json.appointment_time }}\n👨‍⚕️ *Profissional:* {{ $json.professional_name }}\n💼 *Serviço:* {{ $json.service_name }}\n🔢 *Código de Confirmação:* {{ $json.confirmation_code }}\n\nCaso precise reagendar ou cancelar, entre em contato conosco informando seu código de confirmação.\n\nAgradecemos pela preferência!"
       }
     }
     ```

### 5. Configurar a Atualização do Status no Supabase

1. Adicione outro nó "Supabase" após o HTTP Request
2. Configure o nó:
   - **Operation**: Update
   - **Table**: automation_logs
   - **Update Key**: id
   - **Data to Update**: 
     ```json
     {
       "status": "={{ $json.statusCode === 200 ? 'sent' : 'failed' }}",
       "whatsapp_message_id": "={{ $json.body.key ? $json.body.key.id : null }}",
       "error_message": "={{ $json.statusCode !== 200 ? $json.body : null }}",
       "executed_at": "={{ $now() }}",
       "updated_at": "={{ $now() }}"
     }
     ```
   - **Additional Fields**: 
     ```json
     {
       "id": "={{ $json.log_id }}"
     }
     ```

### 6. Configurar o Agendamento do Lembrete

1. Adicione um nó "Schedule Trigger"
2. Configure o nó:
   - **Trigger**: Date & Time
   - **Date & Time**: `={{ new Date($json.appointment_date).setDate(new Date($json.appointment_date).getDate() - 1) }}`

### 7. Configurar o Envio do Lembrete

1. Adicione um nó "HTTP Request" após o Schedule Trigger
2. Configure o nó de forma similar ao envio de confirmação, mas com uma mensagem de lembrete:
   - **Body**: 
     ```json
     {
       "number": "={{ $json.client_phone.replace(/\\D/g, '') }}",
       "options": {
         "delay": 1200
       },
       "textMessage": {
         "text": "=== Agenda Livre - Lembrete de Agendamento ===\n\nOlá {{ $json.client_name }}!\n\nEste é um lembrete do seu agendamento para amanhã.\n\n*Detalhes do Agendamento:*\n📅 *Data:* {{ $json.appointment_date }}\n🕒 *Horário:* {{ $json.appointment_time }}\n👨‍⚕️ *Profissional:* {{ $json.professional_name }}\n💼 *Serviço:* {{ $json.service_name }}\n\nAguardamos sua presença!\n\nPara confirmar, responda com 'OK'.\nPara cancelar, responda com 'CANCELAR'."
       }
     }
     ```

### 8. Configurar a Atualização do Status do Lembrete

1. Adicione outro nó "Supabase" após o HTTP Request do lembrete
2. Configure o nó para atualizar o status do lembrete no banco de dados

### 9. Configurar o Tratamento de Erros

1. Adicione nós "Error Trigger" para capturar erros em cada etapa
2. Configure os nós para registrar os erros no Supabase e/ou enviar notificações

### 10. Ativar o Workflow

1. Clique em "Save" para salvar o workflow
2. Ative o workflow clicando no botão "Active"

## Configuração do Webhook no Supabase

Para que o Supabase chame o n8n quando um novo agendamento for criado, configure a função Edge `send-whatsapp` para chamar o webhook do n8n:

```typescript
// No arquivo supabase/functions/send-whatsapp/index.ts
const n8nWebhookUrl = Deno.env.get('N8N_WEBHOOK_URL') || 'https://n8n.ab7digital.com.br/webhook/agenda-livre/appointment-confirmation';
```

## Testando o Workflow

1. Faça um agendamento na página pública do Agenda Livre
2. Verifique se o n8n recebe o webhook e processa o fluxo
3. Verifique se a mensagem de WhatsApp é enviada via Evolution API
4. Verifique se o status é atualizado no Supabase

## Configuração do Webhook para Respostas do WhatsApp

Para processar respostas dos clientes (confirmações, cancelamentos), configure um webhook adicional:

1. Crie um novo workflow no n8n para receber webhooks da Evolution API
2. Configure a Evolution API para enviar webhooks para o n8n quando receber mensagens
3. Processe as respostas e atualize o status dos agendamentos no Supabase
