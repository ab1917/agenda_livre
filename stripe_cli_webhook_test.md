# Teste de Webhook com Stripe CLI

## 🚀 Configuração da Stripe CLI

A Stripe CLI foi instalada com sucesso! Agora você pode testar webhooks localmente.

### 1. Autenticação

Primeiro, faça login na sua conta Stripe:

```bash
stripe login
```

Isso abrirá uma URL no navegador para autenticação. Você verá um código de pareamento como:
- **Código de pareamento**: `favour-enrich-rapid-posh`
- **URL de autenticação**: `https://dashboard.stripe.com/stripecli/confirm_auth?t=...`

### 2. Configurar Webhook Listener

Após a autenticação, configure o listener para encaminhar eventos para sua Edge Function:

```bash
stripe listen --forward-to https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/stripe-webhook-fixed
```

### 3. Testar Eventos

Em outro terminal, você pode disparar eventos de teste:

#### Eventos de Pagamento
```bash
# Pagamento bem-sucedido
stripe trigger payment_intent.succeeded

# Falha no pagamento
stripe trigger payment_intent.payment_failed
```

#### Eventos de Assinatura
```bash
# Checkout concluído
stripe trigger checkout.session.completed

# Assinatura criada
stripe trigger customer.subscription.created

# Assinatura atualizada
stripe trigger customer.subscription.updated

# Assinatura cancelada
stripe trigger customer.subscription.deleted
```

#### Eventos de Invoice
```bash
# Pagamento de invoice bem-sucedido
stripe trigger invoice.payment_succeeded

# Falha no pagamento de invoice
stripe trigger invoice.payment_failed
```

### 4. Monitorar Logs

Para ver os logs em tempo real:

```bash
stripe logs tail
```

### 5. Webhook Secret

Quando você executar `stripe listen`, a CLI fornecerá um webhook secret temporário:

```
whsec_...
```

**⚠️ Importante**: Para testes locais, você precisa usar este secret temporário na sua Edge Function.

## 🔧 Configuração para Teste

### Opção 1: Usar Webhook Secret Temporário

1. Execute `stripe listen` e copie o webhook secret
2. Configure temporariamente na sua Edge Function
3. Teste os eventos

### Opção 2: Usar Webhook Endpoint Configurado

1. No dashboard do Stripe, configure o endpoint:
   ```
   https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/stripe-webhook-fixed
   ```

2. Selecione os eventos:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`

3. Use o webhook secret permanente do dashboard

## 📊 Verificar Resultados

Após disparar eventos, verifique:

1. **Logs da Edge Function** no dashboard do Supabase
2. **Tabela `webhook_events`** no banco de dados
3. **Atualizações nas tabelas `users` e `subscriptions`**

## 🎯 Comandos Úteis

```bash
# Ver versão da CLI
stripe --version

# Listar webhooks configurados
stripe webhooks list

# Ver eventos recentes
stripe events list

# Detalhes de um evento específico
stripe events retrieve evt_...

# Testar webhook específico
stripe webhooks test we_... --event-type payment_intent.succeeded
```

## 🚨 Troubleshooting

### Erro 404 "Function not found"
- Certifique-se de que a Edge Function `stripe-webhook-fixed` está deployada
- Verifique a URL do webhook

### Erro 400 "Invalid signature"
- Verifique se está usando o webhook secret correto
- Para testes com CLI, use o secret temporário fornecido

### Erro 500 "Internal server error"
- Verifique os logs da Edge Function
- Confirme se a função `register_webhook_event` existe no banco

## ✅ Próximos Passos

1. **Autentique a CLI**: `stripe login`
2. **Deploy a Edge Function** se ainda não foi feito
3. **Configure o listener**: `stripe listen --forward-to ...`
4. **Teste eventos**: `stripe trigger payment_intent.succeeded`
5. **Monitore resultados** no Supabase dashboard

---

**📝 Nota**: Este documento foi criado para facilitar o teste de webhooks do Stripe usando a CLI. A função `stripe-webhook-fixed` já contém todas as correções necessárias para processar os eventos corretamente.