# Documentação Técnica: Integração WhatsApp Agenda Livre

## Arquitetura da Solução

A integração WhatsApp do Agenda Livre utiliza uma arquitetura distribuída com os seguintes componentes:

```
Frontend (React) → Supabase Edge Functions → n8n → Evolution API → WhatsApp
```

### Componentes Principais

1. **Frontend (React)**: Interface de usuário para configuração e gerenciamento de instâncias WhatsApp
2. **Supabase Edge Functions**: Funções serverless que atuam como proxy entre o frontend e as APIs externas
3. **n8n**: Plataforma de automação que orquestra o fluxo de mensagens e eventos
4. **Evolution API**: API de WhatsApp que gerencia as instâncias e conexões com o WhatsApp
5. **Banco de Dados Supabase**: Armazena configurações, logs e status das instâncias

## Fluxo de Dados

### Criação de Instância WhatsApp

1. O usuário solicita a criação de uma instância no frontend
2. O frontend chama a função `WhatsAppInstanceManager.createInstance()`
3. Esta função chama a Edge Function `/functions/v1/evolution-proxy/instance/create`
4. A Edge Function encaminha a solicitação para a Evolution API
5. A Evolution API cria a instância e retorna um QR Code
6. O QR Code é exibido no frontend para o usuário escanear
7. Após escanear, o WhatsApp é conectado à instância

### Envio de Mensagens

1. O sistema inicia o envio de uma mensagem (confirmação ou lembrete)
2. A função `evolutionApi.sendWhatsAppMessage()` é chamada
3. Esta função chama a Edge Function `/functions/v1/send-whatsapp`
4. A Edge Function chama o webhook do n8n
5. O n8n processa a solicitação e chama a Evolution API
6. A Evolution API envia a mensagem para o WhatsApp
7. O resultado é retornado através da cadeia de chamadas

## Componentes Técnicos

### 1. WhatsAppInstanceManager

Classe responsável por gerenciar instâncias WhatsApp:

```typescript
// Principais métodos
static async createInstance(params): Promise<Result>
static async getQRCode(instanceName): Promise<string>
static async checkConnectionStatus(instanceName): Promise<Status>
static async deleteInstance(instanceName): Promise<boolean>
static async configureWebhook(instanceName): Promise<boolean>
```

### 2. Supabase Edge Functions

#### evolution-proxy

Função que atua como proxy para a Evolution API, resolvendo problemas de CORS:

```typescript
// Principais características
- Encaminha requisições para a Evolution API
- Adiciona cabeçalhos CORS apropriados
- Adiciona a chave API nas requisições
- Trata erros e formata respostas
```

#### send-whatsapp

Função que gerencia o envio de mensagens WhatsApp:

```typescript
// Principais características
- Recebe solicitações do frontend
- Chama o webhook do n8n
- Registra logs de automação
- Trata erros e formata respostas
```

### 3. n8n Workflow

Fluxo de trabalho que orquestra as operações WhatsApp:

```
Webhook → Process Request → Conditional Branches → API Calls → Response
```

Principais nós:
- **Evolution API Webhook**: Ponto de entrada para solicitações
- **Process Request Data**: Prepara os dados para processamento
- **Send WhatsApp Message**: Envia mensagens de texto
- **Check Connection Status**: Verifica o status da conexão
- **Create WhatsApp Instance**: Cria novas instâncias

### 4. Banco de Dados

#### Tabelas Principais

- **whatsapp_configs**: Armazena configurações de instâncias WhatsApp por profissional
- **automation_logs**: Registra logs de mensagens enviadas
- **message_templates**: Armazena modelos de mensagens

## Segurança e Considerações

### Autenticação e Autorização

- A Evolution API é protegida por uma chave API
- As Edge Functions são protegidas por políticas de segurança do Supabase
- O n8n utiliza autenticação por webhook

### Tratamento de Erros

- Erros são capturados e registrados em cada camada
- Respostas de erro são formatadas e retornadas ao cliente
- Logs detalhados são mantidos para depuração

### Escalabilidade

- Cada profissional tem sua própria instância WhatsApp
- As Edge Functions são serverless e escalam automaticamente
- O n8n pode ser escalado horizontalmente conforme necessário

## Configuração e Implantação

### Variáveis de Ambiente

```
EVOLUTION_API_URL=https://evo.ab7digital.com.br
EVOLUTION_API_KEY=429683C4C977415CAAFCCE10F7D57E11
N8N_WEBHOOK_URL=https://n8n.ab7digital.com.br/webhook/evolution-api
```

### Implantação

1. Implantar as Edge Functions no Supabase
2. Configurar o fluxo de trabalho no n8n
3. Configurar a Evolution API
4. Atualizar as variáveis de ambiente

## Solução de Problemas

### Logs e Monitoramento

- Logs do frontend: Console do navegador
- Logs das Edge Functions: Painel do Supabase
- Logs do n8n: Painel de execução do n8n
- Logs da Evolution API: Logs do servidor

### Problemas Comuns

1. **Erro de CORS**: Verificar se o proxy está configurado corretamente
2. **Falha na conexão**: Verificar status da instância na Evolution API
3. **Mensagens não entregues**: Verificar formato do número e status da conexão

## Manutenção e Atualizações

### Monitoramento Contínuo

- Verificar regularmente o status das instâncias
- Monitorar logs de erros
- Verificar uso de recursos

### Atualizações

- Atualizar a Evolution API conforme necessário
- Manter o fluxo do n8n atualizado
- Atualizar as Edge Functions conforme necessário
