# Renovação Automática do Ciclo de Cobrança

## Problema Identificado

Anteriormente, quando um pagamento era processado pelo Stripe, o sistema:
- ✅ Atualizava o status da assinatura para `active`
- ❌ **NÃO criava automaticamente um novo ciclo em `plan_limits`**
- ❌ Dependia do usuário acessar a aplicação para o auto-healing funcionar

Isso causava problemas onde:
1. O pagamento era feito mas o ciclo não era renovado
2. O usuário via dados desatualizados até acessar a página
3. A contagem de uso não era resetada no novo ciclo

## Solução Implementada

### 1. Nova Função de Renovação de Ciclo

Criado arquivo: `supabase/functions/stripe-webhook-enhanced/renew-cycle.ts`

**Funções principais:**

#### `renewBillingCycle()`
- Cria um novo registro em `plan_limits` com:
  - Datas corretas do novo período (start e end)
  - Contadores de uso resetados (appointments_used = 0, whatsapp_messages_used = 0)
  - Contagens totais mantidas (services, clients)
  - Limites corretos do plano

#### `updateExistingCycle()`
- Atualiza um ciclo existente se necessário
- Decide automaticamente se deve criar novo ciclo ou atualizar existente
- Baseado na comparação de datas

### 2. Webhook do Stripe Atualizado

Modificado: `supabase/functions/stripe-webhook-enhanced/index.ts`

**Mudanças principais:**

#### Evento: `invoice.payment_succeeded`
```typescript
// ANTES: Apenas atualizava status
await updateSubscription(subscription.id, { 
  status: 'active'
});

// DEPOIS: Renova o ciclo automaticamente
await updateSubscription(subscription.id, { 
  status: 'active',
  current_period_start: currentPeriodStart.toISOString(),
  current_period_end: currentPeriodEnd.toISOString()
});

// NOVO: Cria novo ciclo em plan_limits
await createPlanLimits(
  subscription.user_id, 
  plan.id, 
  currentPeriodStart, 
  currentPeriodEnd, 
  'payment-renewal'
);
```

#### Evento: `checkout.session.completed`
- Agora cria o ciclo inicial com datas corretas
- Usa `current_period_start` e `current_period_end` da assinatura do Stripe

#### Evento: `customer.subscription.updated`
- Renova o ciclo quando há upgrade/downgrade
- Mantém sincronização com as datas do Stripe

#### Evento: `customer.subscription.deleted`
- Cria ciclo do plano FREE com período de 30 dias
- Reseta contadores para limites do plano gratuito

## Como Funciona Agora

### Fluxo de Pagamento Bem-Sucedido

1. **Stripe processa pagamento** → Envia webhook `invoice.payment_succeeded`

2. **Webhook recebe evento** → Extrai dados da assinatura do Stripe

3. **Busca detalhes da assinatura** → Obtém `current_period_start` e `current_period_end`

4. **Atualiza tabela `subscriptions`** → Status = active, datas atualizadas

5. **Cria novo ciclo em `plan_limits`** → 
   - Novo registro com datas corretas
   - Contadores resetados (appointments_used = 0, whatsapp_messages_used = 0)
   - Limites do plano aplicados

6. **Atualiza tabela `professionals`** → Plan code e data de expiração

### Exemplo Prático

**Usuário paga em 23/02/2026:**

```sql
-- Novo registro criado em plan_limits
INSERT INTO plan_limits (
  user_id: '612985af-b040-4c72-8d78-ccbe038973b1',
  plan_id: 'b4f04513-47e3-4d78-824a-4cd59019f2f6', -- START
  current_period_start: '2026-02-23T00:00:00Z',
  current_period_end: '2026-03-23T23:59:59Z',
  appointments_used: 0,  -- RESETADO
  appointments_limit: 100,
  whatsapp_messages_used: 0,  -- RESETADO
  whatsapp_messages_limit: 500,
  services_used: 3,  -- MANTIDO (contagem total)
  services_limit: 10,
  clients_used: 15,  -- MANTIDO (contagem total)
  clients_limit: 1000
)
```

## Benefícios

✅ **Renovação Automática**: Ciclo é renovado imediatamente após pagamento

✅ **Dados Sempre Atualizados**: Não depende do usuário acessar a aplicação

✅ **Contadores Resetados**: Uso do ciclo começa do zero automaticamente

✅ **Sincronização com Stripe**: Datas sempre corretas conforme o Stripe

✅ **Histórico Mantido**: Cada ciclo é um novo registro, mantendo histórico completo

✅ **Fallback Mantido**: Auto-healing no frontend continua funcionando como backup

## Testes Necessários

### 1. Teste de Pagamento Recorrente
- Fazer pagamento de renovação
- Verificar se novo ciclo foi criado em `plan_limits`
- Confirmar que contadores foram resetados

### 2. Teste de Upgrade
- Fazer upgrade de plano
- Verificar se novo ciclo foi criado com limites corretos
- Confirmar que datas estão sincronizadas

### 3. Teste de Cancelamento
- Cancelar assinatura
- Verificar se ciclo FREE foi criado
- Confirmar limites do plano gratuito

## Monitoramento

Para verificar se a renovação está funcionando:

```sql
-- Ver histórico de ciclos de um usuário
SELECT 
  id,
  current_period_start,
  current_period_end,
  appointments_used,
  appointments_limit,
  created_at
FROM plan_limits
WHERE user_id = 'USER_ID_AQUI'
ORDER BY created_at DESC;
```

## Próximos Passos

1. ✅ Implementar renovação automática no webhook
2. ⏳ Testar com pagamento real
3. ⏳ Monitorar logs do webhook
4. ⏳ Validar que contadores são resetados corretamente
5. ⏳ Documentar comportamento para equipe

## Notas Importantes

- O auto-healing no frontend (`UserMetricsService.ts`) continua funcionando como backup
- Cada pagamento cria um NOVO registro em `plan_limits` (não atualiza o existente)
- Isso mantém histórico completo de todos os ciclos
- Contadores de serviços e clientes são mantidos (não resetam por ciclo)
- Contadores de agendamentos e WhatsApp são resetados a cada ciclo
