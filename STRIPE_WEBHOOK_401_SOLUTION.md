# 🔧 Solução para Erro 401 do Webhook Stripe

## 🚨 Problema Identificado

O webhook do Stripe está retornando erro **401 "Missing authorization header"** porque a Edge Function `stripe-webhook-fixed` está configurada para exigir autenticação JWT, mas webhooks do Stripe não enviam tokens de autenticação.

## ✅ Solução Implementada

### 1. Configuração Corrigida

Adicionado no arquivo `supabase/config.toml`:

```toml
[functions.stripe-webhook-fixed]
verify_jwt = false
```

Esta configuração desabilita a verificação JWT para a função webhook, permitindo que o Stripe envie eventos sem autenticação.

### 2. Outras Funções Já Configuradas

As seguintes funções já estavam corretamente configuradas:
- `stripe-webhook`: `verify_jwt = false`
- `create-checkout-session`: `verify_jwt = false`
- `cancel-subscription`: `verify_jwt = false`
- `resume-subscription`: `verify_jwt = false`

## 🚀 Próximos Passos Obrigatórios

### 1. **Re-deploy da Edge Function**

A configuração foi alterada, mas a função precisa ser re-deployada para aplicar as mudanças:

#### Opção A: Dashboard do Supabase (Recomendado)
1. Acesse: https://supabase.com/dashboard/project/oujlbmfqsgwsxddgualz/functions
2. Clique na função `stripe-webhook-fixed`
3. Clique em **"Deploy"** novamente
4. Aguarde a confirmação do deploy

#### Opção B: Supabase CLI (Se disponível)
```bash
supabase functions deploy stripe-webhook-fixed
```

### 2. **Testar Novamente**

Após o re-deploy, execute:
```bash
./test_production_webhook.sh
```

O resultado esperado é:
- **Código HTTP**: 200
- **Resposta**: `{"received":true}`

### 3. **Configurar Webhook no Stripe Dashboard**

Após confirmar que a função funciona:

1. **Acesse**: https://dashboard.stripe.com/webhooks
2. **Clique**: "Add endpoint"
3. **Configure**:
   - **URL**: `https://oujlbmfqsgwsxddgualz.supabase.co/functions/v1/stripe-webhook-fixed`
   - **Eventos**:
     - `checkout.session.completed`
     - `customer.subscription.created`
     - `customer.subscription.updated`
     - `customer.subscription.deleted`
     - `invoice.payment_succeeded`
     - `invoice.payment_failed`
4. **Salvar** e copiar o **Webhook Secret**
5. **Atualizar** a variável `STRIPE_WEBHOOK_SECRET` no Supabase

## 🔍 Verificação do Funcionamento

### Logs da Edge Function
- **URL**: https://supabase.com/dashboard/project/oujlbmfqsgwsxddgualz/functions
- **Procurar por**: Logs da função `stripe-webhook-fixed`
- **Verificar**: Eventos sendo processados sem erros

### Tabela webhook_events
```sql
SELECT * FROM webhook_events 
ORDER BY created_at DESC 
LIMIT 5;
```

### Atualização de Usuários
```sql
SELECT id, email, plan_id, stripe_customer_id, subscription_status 
FROM users 
WHERE stripe_customer_id IS NOT NULL 
ORDER BY updated_at DESC 
LIMIT 5;
```

## 📋 Checklist de Verificação

- [x] Configuração `verify_jwt = false` adicionada
- [ ] Edge Function re-deployada
- [ ] Teste do webhook retorna 200
- [ ] Webhook configurado no Stripe Dashboard
- [ ] Eventos sendo registrados na tabela `webhook_events`
- [ ] Usuários sendo atualizados corretamente

## 🎯 Resultado Esperado

Após seguir todos os passos:

1. **Webhooks do Stripe funcionando** sem erro 401
2. **Eventos sendo processados** e registrados no banco
3. **Usuários sendo atualizados** automaticamente
4. **Planos e limites sendo aplicados** corretamente

## 💡 Explicação Técnica

### Por que o erro 401 ocorria?

Por padrão, as Edge Functions do Supabase exigem autenticação JWT. Quando `verify_jwt = true` (padrão), a função espera um header `Authorization: Bearer <token>`. 

Webhooks do Stripe não enviam tokens JWT - eles usam assinaturas HMAC no header `Stripe-Signature` para autenticação.

### Como a solução funciona?

Com `verify_jwt = false`, a Edge Function:
1. **Não exige** header `Authorization`
2. **Aceita** requisições do Stripe
3. **Verifica** a assinatura usando `Stripe-Signature`
4. **Processa** o evento normalmente

---

**🎉 Esta solução resolve definitivamente o erro 401 do webhook Stripe!**