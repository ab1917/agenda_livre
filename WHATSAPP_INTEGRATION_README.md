# Integração WhatsApp - Agenda Livre

## Visão Geral

Esta documentação descreve a integração completa do WhatsApp com o sistema Agenda Livre, incluindo a função Edge do Supabase, workflows do n8n e configurações necessárias.

## Arquitetura

```
Frontend → Supabase Edge Functions → n8n Workflows → Evolution API → WhatsApp
```

## Componentes Principais

### 1. Função Edge Supabase: `send-whatsapp`

**Localização:** `/supabase/functions/send-whatsapp/index.ts`

**Funcionalidades:**
- Validação de dados de entrada (número, mensagem, instanceId)
- Formatação automática do número de telefone
- Busca de dados de agendamento no Supabase
- Envio autenticado para webhook do n8n
- Tratamento de CORS

**Parâmetros de entrada:**
```json
{
  "number": "5511999999999",
  "message": "Sua mensagem aqui",
  "instanceId": "instance-id",
  "appointment_id": "optional-uuid"
}
```

### 2. Arquivos de Configuração Compartilhada

**CORS:** `/supabase/functions/_shared/cors.ts`
- Configuração de cabeçalhos CORS para requisições cross-origin

**Config:** `/supabase/functions/_shared/config.ts`
- Configurações centralizadas (URLs, chaves de API, cabeçalhos)
- Chave padrão: `agenda-livre-webhook-key`

### 3. Workflows n8n

**Principais workflows:**
- `whatsapp-confirmation-workflow.json` - Confirmação de agendamentos
- `whatsapp-reminder-workflow.json` - Lembretes automáticos
- `whatsapp-response-processing-workflow.json` - Processamento de respostas
- `whatsapp-auto-scheduling-workflow.json` - Agendamento automático

## Configuração

### 1. Variáveis de Ambiente

**Supabase Edge Functions:**
```bash
N8N_WEBHOOK_URL=https://seu-n8n.com/webhook/whatsapp-confirmation
N8N_API_KEY=agenda-livre-webhook-key
SUPABASE_URL=https://oujlbmfqsgwsxddgualz.supabase.co
SUPABASE_ANON_KEY=sua_chave_anonima_aqui
```

**n8n:**
- Configure credenciais "HTTP Header Auth" com nome `apikey` e valor `agenda-livre-webhook-key`
- Configure webhooks para receber requisições da função Edge

### 2. Credenciais n8n

**Header Auth account (ID: MZejFtOVZXlCvjoF):**
- Tipo: HTTP Header Auth
- Nome do cabeçalho: `apikey`
- Valor: `agenda-livre-webhook-key`

### 3. Evolution API

**Configuração necessária:**
- URL da API Evolution
- Token de autenticação
- Instâncias WhatsApp configuradas

## Como Usar

### 1. Envio de Mensagem via Frontend

```javascript
const response = await fetch('https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/send-whatsapp', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer YOUR_SUPABASE_ANON_KEY'
  },
  body: JSON.stringify({
    number: '5511999999999',
    message: 'Olá! Seu agendamento foi confirmado.',
    instanceId: 'main-instance'
  })
})

const result = await response.json()
console.log(result)
```

### 2. Teste da Integração

**Execute o script de teste:**
```bash
node test-whatsapp-integration.js
```

**Ou no navegador:**
```javascript
testWhatsAppIntegration()
```

## Fluxo de Dados

### 1. Confirmação de Agendamento

1. **Frontend** chama função Edge `send-whatsapp`
2. **Função Edge** valida dados e busca informações do agendamento
3. **Função Edge** envia dados para webhook n8n com autenticação
4. **n8n** processa dados e prepara mensagem personalizada
5. **n8n** chama Evolution API para enviar WhatsApp
6. **Evolution API** entrega mensagem via WhatsApp

### 2. Processamento de Respostas

1. **WhatsApp** recebe resposta do usuário
2. **Evolution API** envia webhook para n8n
3. **n8n** processa resposta e atualiza banco de dados
4. **n8n** pode disparar ações automáticas baseadas na resposta

## Estrutura de Arquivos

```
/supabase/functions/
├── send-whatsapp/
│   └── index.ts                 # Função principal
├── _shared/
│   ├── cors.ts                  # Configuração CORS
│   └── config.ts                # Configurações centralizadas

/n8n/
├── whatsapp-confirmation-workflow.json
├── whatsapp-reminder-workflow.json
├── whatsapp-response-processing-workflow.json
├── whatsapp-auto-scheduling-workflow.json
└── outros workflows...

/
├── test-whatsapp-integration.js  # Script de teste
└── WHATSAPP_INTEGRATION_README.md # Esta documentação
```

## Troubleshooting

### Problemas Comuns

**1. Erro "Missing authorization header"**
- Verifique se a credencial n8n está configurada corretamente
- Confirme se a chave `agenda-livre-webhook-key` está sendo enviada

**2. Função Edge não encontrada**
- Verifique se a função foi implantada no Supabase
- Confirme a URL da função Edge

**3. Webhook n8n não responde**
- Verifique se o workflow está ativo
- Confirme a URL do webhook
- Teste a conectividade entre Supabase e n8n

**4. Evolution API não envia mensagem**
- Verifique se a instância WhatsApp está conectada
- Confirme as credenciais da Evolution API
- Teste a API diretamente

### Logs e Debugging

**Função Edge Supabase:**
- Logs disponíveis no dashboard do Supabase
- Use `console.log()` para debugging

**n8n:**
- Visualize execuções no painel do n8n
- Ative logs detalhados nos workflows

**Evolution API:**
- Monitore logs da API
- Verifique status das instâncias

## Segurança

### Boas Práticas

1. **Nunca exponha chaves de API no frontend**
2. **Use HTTPS para todas as comunicações**
3. **Valide todos os dados de entrada**
4. **Implemente rate limiting**
5. **Monitore logs para atividades suspeitas**

### Autenticação

- **Supabase:** Row Level Security (RLS) ativado
- **n8n:** Autenticação por cabeçalho HTTP
- **Evolution API:** Token de autenticação

## Monitoramento

### Métricas Importantes

1. **Taxa de sucesso de envio**
2. **Tempo de resposta das APIs**
3. **Erros de autenticação**
4. **Status das instâncias WhatsApp**

### Alertas

- Configure alertas para falhas de envio
- Monitore desconexões das instâncias WhatsApp
- Acompanhe uso de recursos

## Suporte

Para problemas ou dúvidas:

1. Verifique os logs de cada componente
2. Teste cada etapa individualmente
3. Consulte a documentação das APIs utilizadas
4. Execute o script de teste para validar a integração

---

**Última atualização:** $(date)
**Versão:** 1.0.0