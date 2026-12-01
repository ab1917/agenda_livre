# 🔧 Configuração do Webhook do Mercado Pago

## 📋 Visão Geral

Este documento explica como configurar e usar a edge function do Mercado Pago para processar webhooks de pagamento.

## 🚀 Arquivos Criados

### 1. Edge Function
- **Arquivo**: `supabase/functions/mercadopago-webhook/index.ts`
- **Função**: Processar webhooks do Mercado Pago
- **URL**: `https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/mercadopago-webhook`

## 🔧 Como Fazer o Deploy

### 1. Executar o Script de Deploy
```bash
./deploy_edge_functions.sh
```

Este script irá:
- Fazer deploy da função `mercadopago-webhook`
- Configurar as variáveis de ambiente necessárias

### 2. Verificar o Deploy
Após o deploy, a função estará disponível em:
```
https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/mercadopago-webhook?professional_id=UUID_DO_PROFISSIONAL
```

## 🔗 Configuração no Mercado Pago

### 1. URL do Webhook
Para cada profissional, configure a URL do webhook no dashboard do Mercado Pago:
```
https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/mercadopago-webhook?professional_id=UUID_DO_PROFISSIONAL
```

### 2. Eventos a Configurar
Configure os seguintes eventos no Mercado Pago:
- **Payments** (payment): Para receber notificações de pagamentos

### 3. Configuração por Profissional
Cada profissional deve ter suas configurações na tabela `payment_settings`:
- `professional_id`: UUID do profissional
- `provider`: 'mercadopago'
- `access_token`: Token de acesso do Mercado Pago
- `webhook_url`: URL do webhook (opcional, para referência)

## 📊 Como Funciona

### 1. Fluxo do Webhook
1. Mercado Pago envia webhook para a URL configurada
2. A função verifica a assinatura (se fornecida)
3. Busca as configurações do profissional no banco
4. Registra o evento na tabela `webhook_events`
5. Busca detalhes do pagamento via API do Mercado Pago
6. Atualiza o status do agendamento baseado no status do pagamento

### 2. Status de Pagamento Processados
- **approved**: Pagamento aprovado → Agendamento confirmado
- **rejected/cancelled**: Pagamento rejeitado → Agendamento cancelado
- **refunded**: Pagamento estornado → Agendamento cancelado

### 3. Estrutura do Evento
Os eventos são registrados na tabela `webhook_events` com:
- `event_id`: `mp_{payment_id}_{professional_id}`
- `event_type`: `mercadopago.{action}`
- `event_data`: Dados completos do evento + professional_id + provider

## 🔍 Verificação e Debug

### 1. Verificar Eventos Registrados
```sql
SELECT * FROM webhook_events 
WHERE event_type LIKE 'mercadopago.%' 
ORDER BY created_at DESC 
LIMIT 10;
```

### 2. Verificar Logs da Função
No dashboard do Supabase:
1. Vá para **Edge Functions**
2. Selecione **mercadopago-webhook**
3. Veja os logs em tempo real

### 3. Testar a Função
Você pode testar a função enviando um POST para:
```
https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/mercadopago-webhook?professional_id=UUID_DO_PROFISSIONAL
```

Com um payload de teste:
```json
{
  "id": "12345",
  "action": "payment.updated",
  "type": "payment",
  "data": {
    "id": "67890"
  },
  "date_created": "2025-01-01T12:00:00Z",
  "live_mode": false,
  "user_id": 123456
}
```

## 🔐 Segurança

### 1. Verificação de Assinatura
A função verifica a assinatura do webhook usando:
- Header `x-signature` do Mercado Pago
- Access token do profissional como chave secreta
- Algoritmo HMAC SHA-256

### 2. Validação de Professional ID
- O `professional_id` deve ser fornecido na URL
- As configurações do profissional devem existir no banco
- Apenas eventos para profissionais válidos são processados

## 📝 Configuração no Sistema

### 1. Tabela payment_settings
Cada profissional deve ter um registro:
```sql
INSERT INTO payment_settings (
  professional_id,
  provider,
  access_token,
  public_key,
  webhook_url,
  is_active
) VALUES (
  'uuid-do-profissional',
  'mercadopago',
  'APP_USR-access-token',
  'APP_USR-public-key',
  'https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/mercadopago-webhook?professional_id=uuid-do-profissional',
  true
);
```

### 2. Campo payment_id nos Agendamentos
Os agendamentos devem ter o campo `payment_id` preenchido com o `external_reference` do pagamento do Mercado Pago para que o webhook possa encontrar e atualizar o agendamento correto.

## 🚨 Troubleshooting

### 1. Webhook não está sendo recebido
- Verifique se a URL está correta no Mercado Pago
- Verifique se o `professional_id` está na URL
- Verifique os logs da edge function

### 2. Erro 404
- Verifique se a função foi deployada corretamente
- Execute `./deploy_edge_functions.sh` novamente

### 3. Erro 401 (Invalid signature)
- Verifique se o access_token está correto na tabela `payment_settings`
- Verifique se o header `x-signature` está sendo enviado pelo Mercado Pago

### 4. Agendamento não está sendo atualizado
- Verifique se o `payment_id` no agendamento corresponde ao `external_reference` do pagamento
- Verifique se o status do pagamento é um dos processados (approved, rejected, cancelled, refunded)

## 📞 Suporte

Para problemas ou dúvidas:
1. Verifique os logs da edge function no Supabase
2. Consulte a tabela `webhook_events` para ver se os eventos estão sendo registrados
3. Verifique a documentação oficial do Mercado Pago: https://www.mercadopago.com.br/developers/pt/docs/your-integrations/notifications/webhooks