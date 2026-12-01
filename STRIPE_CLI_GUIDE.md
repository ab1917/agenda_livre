# 🚀 Guia Completo - Stripe CLI para Testes de Webhook

## ✅ Status Atual

- ✅ **Stripe CLI instalada**: versão 1.28.0
- ❌ **Autenticação pendente**: necessário fazer login
- ✅ **Scripts de teste criados**
- ✅ **Edge Function corrigida**: `stripe-webhook-fixed`

## 🔑 Passo 1: Autenticação

### Fazer Login na Stripe CLI

```bash
stripe login
```

**O que acontece:**
1. A CLI exibirá um código de pareamento (ex: `favour-enrich-rapid-posh`)
2. Uma URL será fornecida para autenticação
3. Abra a URL no navegador e confirme a autenticação
4. Volte ao terminal - a CLI estará autenticada

### Verificar Autenticação

```bash
# Verificar se está autenticado
stripe events list --limit 1

# Ver informações da conta
stripe account get
```

## 🎯 Passo 2: Testar payment_intent.succeeded

### Método 1: Comando Direto

```bash
# Disparar evento de teste
stripe trigger payment_intent.succeeded
```

### Método 2: Usar Script Automatizado

```bash
# Executar script de teste
node test_stripe_payment_intent.cjs
```

## 🔄 Passo 3: Configurar Webhook Listener (Opcional)

Para testes em tempo real com forwarding:

```bash
# Terminal 1: Iniciar listener
stripe listen --forward-to https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/stripe-webhook-fixed

# Terminal 2: Disparar eventos
stripe trigger payment_intent.succeeded
stripe trigger checkout.session.completed
stripe trigger invoice.payment_succeeded
```

## 📊 Passo 4: Monitorar Resultados

### Ver Logs em Tempo Real

```bash
stripe logs tail
```

### Verificar Eventos Específicos

```bash
# Listar eventos recentes
stripe events list --limit 10

# Ver detalhes de um evento
stripe events retrieve evt_1234567890
```

### Verificar no Supabase

1. **Dashboard do Supabase** → Edge Functions → Logs
2. **Banco de dados** → Tabela `webhook_events`
3. **SQL Editor**:
   ```sql
   SELECT * FROM webhook_events ORDER BY created_at DESC LIMIT 10;
   ```

## 🛠️ Comandos Úteis da Stripe CLI

### Eventos de Teste Disponíveis

```bash
# Pagamentos
stripe trigger payment_intent.succeeded
stripe trigger payment_intent.payment_failed
stripe trigger payment_method.attached

# Checkout
stripe trigger checkout.session.completed
stripe trigger checkout.session.expired

# Assinaturas
stripe trigger customer.subscription.created
stripe trigger customer.subscription.updated
stripe trigger customer.subscription.deleted
stripe trigger customer.subscription.trial_will_end

# Invoices
stripe trigger invoice.payment_succeeded
stripe trigger invoice.payment_failed
stripe trigger invoice.created

# Customers
stripe trigger customer.created
stripe trigger customer.updated
stripe trigger customer.deleted
```

### Gerenciamento de Webhooks

```bash
# Listar webhooks configurados
stripe webhooks list

# Criar webhook endpoint
stripe webhooks create \
  --url https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/stripe-webhook-fixed \
  --events payment_intent.succeeded,checkout.session.completed

# Testar webhook específico
stripe webhooks test we_1234567890 --event-type payment_intent.succeeded
```

### Informações da Conta

```bash
# Ver informações da conta
stripe account get

# Ver chaves API
stripe config --list

# Alternar entre contas (se múltiplas)
stripe config --set account acct_1234567890
```

## 🔧 Troubleshooting

### Erro: "You are not authenticated"

```bash
# Solução: Fazer login novamente
stripe login
```

### Erro: "Function not found" (404)

1. Verificar se a Edge Function está deployada:
   - Acesse o Dashboard do Supabase
   - Vá em Edge Functions
   - Confirme que `stripe-webhook-fixed` existe

2. Se não estiver deployada, faça o deploy manual:
   - Copie o código de `supabase/functions/stripe-webhook-fixed/index.ts`
   - Cole no editor do dashboard
   - Salve e publique

### Erro: "Invalid signature" (400)

1. Para testes com CLI, use o webhook secret temporário
2. Para produção, use o secret do dashboard do Stripe

### Erro: "Internal server error" (500)

1. Verifique os logs da Edge Function
2. Confirme se a função `register_webhook_event` existe no banco
3. Verifique as variáveis de ambiente (SUPABASE_URL, SUPABASE_ANON_KEY)

## 📋 Checklist de Verificação

### Antes de Testar

- [ ] Stripe CLI instalada e autenticada
- [ ] Edge Function `stripe-webhook-fixed` deployada
- [ ] Variáveis de ambiente configuradas no Supabase
- [ ] Função `register_webhook_event` existe no banco

### Após Disparar Evento

- [ ] Verificar logs da Edge Function
- [ ] Consultar tabela `webhook_events`
- [ ] Confirmar processamento dos dados
- [ ] Verificar atualizações nas tabelas relacionadas

## 🎯 Exemplo Completo

```bash
# 1. Autenticar
stripe login

# 2. Verificar autenticação
stripe events list --limit 1

# 3. Disparar evento de teste
stripe trigger payment_intent.succeeded

# 4. Monitorar logs
stripe logs tail

# 5. Verificar resultado no Supabase
# (Acesse o dashboard e verifique a tabela webhook_events)
```

## 📝 Próximos Passos

1. **Execute**: `stripe login` para autenticar
2. **Teste**: `stripe trigger payment_intent.succeeded`
3. **Monitore**: Verifique os logs no Supabase Dashboard
4. **Valide**: Confirme os dados na tabela `webhook_events`

---

**💡 Dica**: Mantenha um terminal com `stripe logs tail` rodando durante os testes para monitorar em tempo real!

**🔗 Links Úteis**:
- [Stripe CLI Documentation](https://stripe.com/docs/stripe-cli)
- [Webhook Testing Guide](https://stripe.com/docs/webhooks/test)
- [Supabase Edge Functions](https://supabase.com/docs/guides/functions)