# Guia de Integração WhatsApp - Agenda Livre

Este guia explica como configurar e utilizar a integração entre o Agenda Livre, n8n e Evolution API para envio de mensagens WhatsApp para todos os clientes.

## Visão Geral

A integração utiliza os seguintes componentes:

1. **Evolution API**: API de WhatsApp que gerencia as instâncias e conexões
2. **n8n**: Plataforma de automação que orquestra o fluxo de mensagens
3. **Supabase Edge Functions**: Funções serverless que servem como proxy entre o frontend e as APIs

## Arquitetura da Solução

```
Frontend (Agenda Livre) → Supabase Edge Functions → n8n → Evolution API → WhatsApp
```

## Configuração do n8n

### 1. Importar o Fluxo de Trabalho

1. Acesse o painel administrativo do n8n
2. Vá para "Workflows" e clique em "Import from File"
3. Selecione o arquivo `whatsapp-integration-workflow.json` disponível na pasta `n8n/`
4. Salve o fluxo importado

### 2. Configurar Credenciais

1. No n8n, vá para "Credentials"
2. Crie uma nova credencial do tipo "HTTP Header Auth" chamada "Evolution API"
3. Configure com o seguinte cabeçalho:
   - Nome: `apikey`
   - Valor: `429683C4C977415CAAFCCE10F7D57E11` (ou a chave API atual)

### 3. Ativar o Fluxo

1. Abra o fluxo "WhatsApp Integration - Agenda Livre"
2. Verifique se o nó "Evolution API Webhook" está ativo
3. Copie a URL do webhook (será algo como `https://n8n.ab7digital.com.br/webhook/evolution-api`)
4. Clique em "Activate" para ativar o fluxo

## Configuração da Supabase Edge Function

A função Edge `send-whatsapp` já está configurada para atuar como proxy entre o frontend e o n8n. Certifique-se de que as seguintes variáveis de ambiente estejam configuradas no projeto Supabase:

- `N8N_WEBHOOK_URL`: URL do webhook do n8n (ex: `https://n8n.ab7digital.com.br/webhook/evolution-api`)
- `N8N_API_KEY`: Chave de API do n8n (se necessário)

## Configuração da Evolution API

A Evolution API deve estar configurada para aceitar requisições do proxy. O proxy `evolution-proxy` já foi implementado para resolver os problemas de CORS.

## Uso da Integração

### Criação de Instâncias WhatsApp

Para criar uma nova instância WhatsApp para um profissional:

1. O profissional acessa a seção "WhatsApp" no painel
2. Clica em "Criar Instância"
3. O sistema gera um QR Code através da Evolution API
4. O profissional escaneia o QR Code com o WhatsApp do celular
5. A conexão é estabelecida e registrada no banco de dados

### Envio de Mensagens

Para enviar mensagens WhatsApp:

```typescript
// Exemplo de envio de mensagem
import { evolutionApi } from '@/utils/evolutionApi';

const result = await evolutionApi.sendWhatsAppMessage({
  phone: '5511999999999',
  message: 'Olá, esta é uma mensagem de teste!',
  instanceId: 'nome-da-instancia'
});

if (result.success) {
  console.log('Mensagem enviada com sucesso!');
} else {
  console.error('Erro ao enviar mensagem:', result.error);
}
```

### Automação de Confirmações e Lembretes

O sistema automaticamente:

1. Envia confirmações após um agendamento (configurável em minutos)
2. Envia lembretes antes do horário agendado (configurável em horas)
3. Registra todas as mensagens enviadas na tabela `automation_logs`

## Solução de Problemas

### Erros de CORS

Se ocorrerem erros de CORS ao chamar a Evolution API:

1. Verifique se está usando o proxy Supabase Edge Function
2. Certifique-se de que as chamadas estão sendo feitas para `/functions/v1/evolution-proxy/...`
3. Verifique os logs da função Edge para identificar possíveis erros

### Falhas na Conexão WhatsApp

Se a conexão WhatsApp falhar:

1. Verifique o status da instância no painel da Evolution API
2. Tente gerar um novo QR Code
3. Verifique se o celular tem uma conexão estável com a internet
4. Certifique-se de que o WhatsApp no celular está atualizado

### Mensagens não Entregues

Se as mensagens não forem entregues:

1. Verifique o status da conexão da instância
2. Confirme se o número de telefone está no formato correto (com código do país)
3. Verifique os logs do n8n para identificar possíveis erros

## Manutenção

### Monitoramento

Monitore regularmente:

1. O status das instâncias WhatsApp na Evolution API
2. Os logs do n8n para identificar falhas no fluxo
3. Os logs das funções Edge do Supabase

### Atualizações

Quando houver atualizações:

1. Atualize o fluxo do n8n conforme necessário
2. Mantenha a Evolution API atualizada para a versão mais recente
3. Atualize as funções Edge do Supabase conforme necessário

## Recursos Adicionais

- [Documentação da Evolution API](https://docs.evolution-api.com)
- [Documentação do n8n](https://docs.n8n.io)
- [Documentação do Supabase Edge Functions](https://supabase.com/docs/guides/functions)
