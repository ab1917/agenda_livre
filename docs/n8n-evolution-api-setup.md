# Configuração do n8n e Evolution API para WhatsApp

Este documento descreve como configurar o n8n e a Evolution API para envio de mensagens via WhatsApp no Agenda Livre.

## Pré-requisitos

1. Um servidor para hospedar o n8n
2. Um servidor para hospedar a Evolution API
3. Um número de WhatsApp registrado

## Instalação do n8n

```bash
# Usando Docker
docker run -it --rm \
  --name n8n \
  -p 5678:5678 \
  -v ~/.n8n:/home/node/.n8n \
  n8nio/n8n
```

Acesse o n8n em `http://localhost:5678`

## Instalação da Evolution API

```bash
# Clone o repositório
git clone https://github.com/EvolutionAPI/evolution-api.git

# Entre no diretório
cd evolution-api

# Instale as dependências
npm install

# Configure o arquivo .env
cp .env.example .env

# Inicie a API
npm start
```

## Configuração do Webhook no n8n

1. Crie um novo workflow no n8n
2. Adicione um nó "Webhook" como trigger
3. Configure o webhook para receber requisições POST
4. Salve o webhook e copie a URL gerada

## Configuração da Evolution API

1. Edite o arquivo `.env` da Evolution API
2. Configure as seguintes variáveis:
   ```
   PORT=8080
   DOMAIN=localhost:8080
   WEBHOOK_URL=http://seu-n8n:5678/webhook/evolution-api
   ```

## Configuração do Workflow no n8n

1. No workflow iniciado pelo webhook, adicione um nó "HTTP Request"
2. Configure o nó para fazer uma requisição POST para a Evolution API:
   - URL: `http://seu-evolution-api:8080/message/sendText/{instanceName}`
   - Método: POST
   - Corpo da requisição:
     ```json
     {
       "number": "{{$json.phoneNumber}}",
       "options": {
         "delay": 1200
       },
       "textMessage": {
         "text": "{{$json.message}}"
       }
     }
     ```

## Configuração das Variáveis de Ambiente no Supabase

No painel administrativo do Supabase, configure as seguintes variáveis de ambiente para a função Edge `send-whatsapp`:

```
N8N_WEBHOOK_URL=https://seu-n8n.com/webhook/agenda-livre
N8N_API_KEY=sua-chave-api-do-n8n
```

## Testando a Integração

1. Faça um agendamento na página pública
2. Verifique se a mensagem de WhatsApp é enviada
3. Verifique os logs no n8n e na Evolution API

## Solução de Problemas

### Mensagens não estão sendo enviadas

1. Verifique se o n8n está rodando e acessível
2. Verifique se a Evolution API está rodando e acessível
3. Verifique se o número de WhatsApp está conectado na Evolution API
4. Verifique os logs da função Edge no Supabase

### Erros na Evolution API

1. Verifique se o QR Code foi escaneado corretamente
2. Reinicie a Evolution API se necessário
3. Verifique se o número não está bloqueado pelo WhatsApp

## Recursos Adicionais

- [Documentação do n8n](https://docs.n8n.io/)
- [Documentação da Evolution API](https://github.com/EvolutionAPI/evolution-api/wiki)
- [Supabase Edge Functions](https://supabase.com/docs/guides/functions)
