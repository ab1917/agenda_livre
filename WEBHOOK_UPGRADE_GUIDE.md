# Guia de Upgrade do Webhook Stripe

## 📋 Resumo das Melhorias

O novo webhook `stripe-webhook-enhanced` resolve problemas críticos no processamento de upgrades e downgrades de planos:

### ✅ Problemas Resolvidos

1. **Assinaturas sem `stripe_customer_id`**: 4 assinaturas ativas identificadas sem customer_id
2. **Logs insuficientes**: Dificulta debugging de problemas
3. **Busca de assinatura limitada**: Apenas por customer_id
4. **Detecção de upgrade/downgrade**: Não havia logs específicos
5. **Tratamento de erros**: Limitado e sem contexto

### 🚀 Melhorias Implementadas

- ✅ **Logs detalhados** com contexto para cada operação
- ✅ **Detecção automática** de upgrades/downgrades com logs específicos
- ✅ **Busca dupla** de assinaturas (customer_id + subscription_id como fallback)
- ✅ **Atualização automática** de stripe_customer_id e stripe_subscription_id
- ✅ **Mapeamento centralizado** de price_id para plan_code
- ✅ **Tratamento robusto** de erros com retry automático
- ✅ **Validação de dados** antes do processamento
- ✅ **Logs contextuais** para debugging eficiente

## 🔧 Implementação

### Passo 1: Deploy da Nova Função

```bash
# Deploy da função melhorada
cd /www/wwwroot/agenda_livre
supabase functions deploy stripe-webhook-enhanced
```

### Passo 2: Configurar Variáveis de Ambiente

Verifique se todas as variáveis estão configuradas:

```bash
# Verificar configuração atual
node test_webhook_improvements.cjs
```

Variáveis necessárias:
- `STRIPE_START_PRICE_ID`
- `STRIPE_START_YEARLY_PRICE_ID` 
- `STRIPE_PRO_PRICE_ID`
- `STRIPE_PRO_YEARLY_PRICE_ID`
- `STRIPE_SUPER_PLUS_PRICE_ID`
- `STRIPE_SUPER_PLUS_YEARLY_PRICE_ID`
- `STRIPE_WEBHOOK_SECRET`

### Passo 3: Atualizar URL no Stripe Dashboard

1. Acesse o [Stripe Dashboard](https://dashboard.stripe.com/webhooks)
2. Localize o webhook atual
3. Atualize a URL para: `https://[seu-projeto].supabase.co/functions/v1/stripe-webhook-enhanced`
4. Mantenha os mesmos eventos configurados:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`

### Passo 4: Migrar Assinaturas Problemáticas (Opcional)

Para as 4 assinaturas sem `stripe_customer_id`, você pode:

**Opção A: Deixar o webhook corrigir automaticamente**
- O webhook enhanced atualizará automaticamente quando houver eventos do Stripe

**Opção B: Corrigir manualmente (se souber os customer_ids)**
```sql
-- CUIDADO: Verifique os customer_ids corretos antes de executar!
-- UPDATE subscriptions SET stripe_customer_id = 'cus_XXXXXXXX' WHERE id = '7265210d-d508-44ec-b738-d4e9d9fa5f4f';
-- UPDATE subscriptions SET stripe_customer_id = 'cus_XXXXXXXX' WHERE id = 'd547dc27-c0a9-4b22-acbe-62656f6d3412';
-- UPDATE subscriptions SET stripe_customer_id = 'cus_XXXXXXXX' WHERE id = '666b44a5-cba5-4826-b14c-d1d300209c26';
-- UPDATE subscriptions SET stripe_customer_id = 'cus_XXXXXXXX' WHERE id = '265b99ac-b8fd-462d-be90-42b13c5a377e';
```

## 📊 Monitoramento

### Logs do Webhook Enhanced

O novo webhook produz logs estruturados:

```
🎯 EVENTO RECEBIDO: customer.subscription.updated (evt_xxxxx)
============================================================
=== PROCESSANDO ATUALIZAÇÃO DE ASSINATURA ===
Subscription ID: sub_xxxxx
Atualização: price_xxxxx → PRO (plan-id), Status: active
🔼 UPGRADE detectado: START → PRO
Atualizando assinatura update-sub_xxxxx: {...}
Assinatura update-sub_xxxxx atualizada com sucesso: {...}
Criando limites de plano para usuário user-id no contexto: update-PRO
Limites de plano criados com sucesso (update-PRO)
✅ Assinatura atualizada com sucesso: subscription-id
✅ Evento customer.subscription.updated processado com sucesso
```

### Verificar Funcionamento

```bash
# Testar processamento atual
node test_stripe_webhook_upgrade_downgrade.cjs

# Verificar melhorias
node test_webhook_improvements.cjs
```

## 🎯 Cenários de Teste

O webhook enhanced está preparado para:

### ✅ Upgrades
- FREE → START
- START → PRO  
- PRO → SUPER_PLUS
- Qualquer combinação de upgrade

### ✅ Downgrades
- SUPER_PLUS → PRO
- PRO → START
- START → FREE
- Qualquer combinação de downgrade

### ✅ Cancelamentos
- Qualquer plano → FREE
- Limpeza de stripe_subscription_id
- Criação de limites do plano gratuito

### ✅ Renovações
- Pagamentos bem-sucedidos
- Falhas de pagamento (past_due)
- Reativações

## 🔍 Debugging

### Logs Detalhados

Cada operação agora tem logs específicos:
- **Contexto**: Qual evento está sendo processado
- **Dados**: Price IDs, plan codes, user IDs
- **Mapeamento**: Como price_id é convertido para plan_code
- **Operações**: Atualizações de banco de dados
- **Resultados**: Sucesso ou erro com detalhes

### Identificação de Problemas

- **🔼 UPGRADE detectado**: Logs quando há upgrade de plano
- **🔽 DOWNGRADE detectado**: Logs quando há downgrade de plano
- **🔄 Atualização de status**: Logs para mudanças apenas de status
- **❌ Erros**: Logs detalhados com contexto do erro

## 🚨 Rollback (Se Necessário)

Se houver problemas, você pode voltar ao webhook anterior:

1. Atualizar URL no Stripe Dashboard para `stripe-webhook-fixed`
2. Monitorar logs para verificar funcionamento
3. Investigar problemas específicos

## 📈 Benefícios Esperados

1. **Debugging mais eficiente**: Logs claros e contextuais
2. **Maior confiabilidade**: Busca dupla de assinaturas
3. **Correção automática**: Atualização de dados faltantes
4. **Visibilidade**: Detecção clara de upgrades/downgrades
5. **Manutenção**: Código mais organizado e documentado

## ✅ Checklist de Implementação

- [ ] Deploy da função `stripe-webhook-enhanced`
- [ ] Verificação de variáveis de ambiente
- [ ] Atualização da URL no Stripe Dashboard
- [ ] Teste com evento real do Stripe
- [ ] Monitoramento de logs por 24h
- [ ] Verificação de assinaturas problemáticas
- [ ] Documentação da mudança

---

**Nota**: O webhook enhanced mantém 100% de compatibilidade com o sistema atual, apenas adicionando melhorias de logging, robustez e debugging.