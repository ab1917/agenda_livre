# Integração Multi-Cliente com n8n - WhatsApp Automation

## Visão Geral

Este documento explica como conectar cada cliente (profissional) à automação do n8n, permitindo que cada um tenha sua própria instância WhatsApp e receba webhooks personalizados.

## Problema Atual

O workflow atual (`whatsapp_connection_workflow.json`) está configurado para uma única instância (`agenda_livre`) e não diferencia entre diferentes profissionais/clientes.

## Solução: Webhook Dinâmico por Instância

### 1. Modificação do Webhook n8n

O webhook atual precisa ser modificado para aceitar diferentes instâncias:

**URL Atual:**
```
POST /webhook/evolution-api/connection-status
```

**Nova URL Dinâmica:**
```
POST /webhook/evolution-api/connection-status/:instanceName
```

### 2. Configuração do Evolution API

Cada instância criada pelo `WhatsAppInstanceManager` deve ter seu webhook configurado para:

```javascript
// No método configureWebhook do WhatsAppInstanceManager
static async configureWebhook(instanceName: string): Promise<boolean> {
  const webhookUrl = `${process.env.N8N_WEBHOOK_URL}/evolution-api/connection-status/${instanceName}`;
  
  const response = await fetch(`${this.EVOLUTION_API_URL}/webhook/set/${instanceName}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': process.env.EVOLUTION_API_KEY!
    },
    body: JSON.stringify({
      url: webhookUrl,
      webhook_by_events: false,
      webhook_base64: false,
      events: [
        'APPLICATION_STARTUP',
        'QRCODE_UPDATED', 
        'CONNECTION_UPDATE',
        'MESSAGES_UPSERT'
      ]
    })
  });
  
  return response.ok;
}
```

### 3. Modificação do Workflow n8n

#### A. Webhook Node

```json
{
  "parameters": {
    "httpMethod": "POST",
    "path": "evolution-api/connection-status/:instanceName",
    "authentication": "headerAuth",
    "options": {}
  },
  "name": "Webhook Multi-Instance",
  "type": "n8n-nodes-base.webhook"
}
```

#### B. Extração da Instância

Adicionar um nó para extrair o `instanceName` da URL:

```json
{
  "parameters": {
    "keepOnlySet": true,
    "values": {
      "string": [
        {
          "name": "instanceName",
          "value": "={{ $node.Webhook.parameter.instanceName }}"
        },
        {
          "name": "event",
          "value": "={{ $json.event }}"
        },
        {
          "name": "data",
          "value": "={{ $json.data }}"
        }
      ]
    }
  },
  "name": "Extract Instance Data",
  "type": "n8n-nodes-base.set"
}
```

#### C. Buscar Dados do Profissional

Adicionar nó para buscar informações do profissional baseado na instância:

```json
{
  "parameters": {
    "operation": "get",
    "tableId": "whatsapp_connection",
    "filterType": "manual",
    "matchType": "allFilters",
    "filters": {
      "conditions": [
        {
          "keyName": "instance_name",
          "condition": "equals",
          "keyValue": "={{ $json.instanceName }}"
        }
      ]
    }
  },
  "name": "Get Professional Data",
  "type": "n8n-nodes-base.supabase"
}
```

#### D. Atualização dos Nós Supabase

Todos os nós que atualizam o Supabase devem usar o `instanceName` dinâmico:

```json
{
  "parameters": {
    "operation": "update",
    "tableId": "whatsapp_connection",
    "filterType": "manual",
    "matchType": "allFilters",
    "filters": {
      "conditions": [
        {
          "keyName": "instance_name",
          "condition": "equals",
          "keyValue": "={{ $json.instanceName }}"
        }
      ]
    },
    "updateFields": {
      "values": {
        "qr_code": "={{ $json.qrcode.base64 }}",
        "qr_code_url": "={{ $json.qrCodeUrl }}",
        "updated_at": "={{ new Date().toISOString() }}"
      }
    }
  },
  "name": "Update QR Code Dynamic",
  "type": "n8n-nodes-base.supabase"
}
```

### 4. Personalização de Notificações

#### A. Email Personalizado por Profissional

```json
{
  "parameters": {
    "fromEmail": "noreply@agendalivre.app",
    "toEmail": "={{ $json.professional_email || $env.ADMIN_EMAIL }}",
    "subject": "QR Code WhatsApp - {{ $json.professional_name }}",
    "text": "Olá {{ $json.professional_name }},\n\nSeu QR Code WhatsApp foi gerado.\n\nAcesse: https://agendalivre.app/whatsapp-automation\n\nInstância: {{ $json.instanceName }}"
  },
  "name": "Send Personalized Email",
  "type": "n8n-nodes-base.emailSend"
}
```

### 5. Implementação no Sistema

#### A. Atualizar WhatsAppInstanceManager

```typescript
// Adicionar ao método createInstance
static async createInstance(params: CreateInstanceParams): Promise<CreateInstanceResult> {
  try {
    // ... código existente ...
    
    // Configurar webhook específico para esta instância
    await this.configureWebhook(instanceName);
    
    // ... resto do código ...
  } catch (error) {
    // ... tratamento de erro ...
  }
}

static async configureWebhook(instanceName: string): Promise<boolean> {
  const webhookUrl = `${process.env.N8N_WEBHOOK_URL}/webhook/evolution-api/connection-status/${instanceName}`;
  
  const response = await fetch(`${this.EVOLUTION_API_URL}/webhook/set/${instanceName}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': process.env.EVOLUTION_API_KEY!
    },
    body: JSON.stringify({
      url: webhookUrl,
      webhook_by_events: false,
      webhook_base64: false,
      events: [
        'APPLICATION_STARTUP',
        'QRCODE_UPDATED', 
        'CONNECTION_UPDATE',
        'MESSAGES_UPSERT'
      ]
    })
  });
  
  return response.ok;
}
```

#### B. Variáveis de Ambiente

Adicionar ao `.env`:

```env
# n8n Webhook URL base
N8N_WEBHOOK_URL=https://seu-n8n.com/webhook

# Evolution API
EVOLUTION_API_URL=https://sua-evolution-api.com
EVOLUTION_API_KEY=sua-chave-api
```

### 6. Fluxo Completo

1. **Profissional se cadastra** → Sistema cria instância automaticamente
2. **WhatsAppInstanceManager.createInstance()** → Cria instância na Evolution API
3. **configureWebhook()** → Configura webhook específico: `/webhook/evolution-api/connection-status/prof_123`
4. **Evolution API** → Envia eventos para webhook específico do profissional
5. **n8n Workflow** → Processa evento, identifica profissional pela instância
6. **Supabase** → Atualiza dados específicos do profissional
7. **Notificações** → Envia emails personalizados para o profissional

### 7. Benefícios

- ✅ **Isolamento**: Cada profissional tem sua própria instância
- ✅ **Personalização**: Notificações específicas por profissional
- ✅ **Escalabilidade**: Suporte a milhares de profissionais
- ✅ **Rastreabilidade**: Logs específicos por instância
- ✅ **Segurança**: Dados isolados por profissional

### 8. Próximos Passos

1. Modificar o workflow n8n existente
2. Atualizar o `WhatsAppInstanceManager`
3. Testar com múltiplas instâncias
4. Implementar monitoramento por instância
5. Criar dashboard para acompanhar status de todas as instâncias

## Exemplo de Payload do Webhook

```json
{
  "instanceName": "prof_abc123def456",
  "event": "qr",
  "data": {
    "qrcode": {
      "base64": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA..."
    }
  },
  "professional": {
    "id": "abc123def456",
    "name": "Dr. João Silva",
    "email": "joao@exemplo.com"
  }
}
```

Esta implementação garante que cada profissional tenha sua automação WhatsApp completamente isolada e personalizada.