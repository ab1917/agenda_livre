# Implementação do Ciclo de Cobrança Correto

## Resumo da Solução

A solução implementa um sistema de ciclo de cobrança baseado na **data real do último pagamento**, garantindo que:
- Se o pagamento anterior foi dia 01/08, a próxima cobrança será dia 01/09
- Os dados são atualizados automaticamente pelos webhooks do Stripe
- As métricas do dashboard e página de subscription mostram informações precisas

## Arquivos Criados

### 1. Scripts SQL
- `CLEAN_AND_RECREATE_STRIPE_PAYMENTS.sql` - Limpa e recria a tabela
- `CREATE_STRIPE_PAYMENT_FUNCTIONS.sql` - Cria as funções necessárias
- `CREATE_STRIPE_PAYMENTS_TABLE_SIMPLE.sql` - Versão simplificada da tabela

### 2. Serviços TypeScript
- `src/services/StripePaymentService.ts` - Serviço para gerenciar pagamentos
- Atualização em `src/utils/subscriptionDataProcessor.ts` - Usa dados reais de pagamento

### 3. Componentes React
- `src/components/subscription/BillingCycleCard.tsx` - Card com informações precisas de cobrança
- Atualização em `src/pages/SubscriptionPage.tsx` - Inclui o novo componente

### 4. Webhook do Stripe
- `supabase/functions/stripe-webhook-payment-handler/index.ts` - Processa webhooks do Stripe

### 5. Scripts de Teste e Migração
- `test_stripe_payments_simple.cjs` - Teste básico da implementação
- `migrate_plan_limits_to_stripe_payments.cjs` - Migra dados existentes

## Passos para Implementação

### 1. Criar a Tabela no Supabase
```sql
-- Execute no SQL Editor do Supabase:
-- 1. CLEAN_AND_RECREATE_STRIPE_PAYMENTS.sql
-- 2. CREATE_STRIPE_PAYMENT_FUNCTIONS.sql
```

### 2. Testar a Implementação
```bash
# Execute no terminal:
node test_stripe_payments_simple.cjs
```

### 3. Configurar Webhook do Stripe
1. No dashboard do Stripe, vá em "Developers" > "Webhooks"
2. Adicione endpoint: `https://seu-projeto.supabase.co/functions/v1/stripe-webhook-payment-handler`
3. Selecione eventos:
   - `payment_intent.succeeded`
   - `invoice.payment_succeeded`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`

### 4. Migrar Dados Existentes (Opcional)
```bash
# Execute apenas se quiser popular com dados existentes:
node migrate_plan_limits_to_stripe_payments.cjs
```

## Como Funciona

### 1. Registro de Pagamentos
- Webhooks do Stripe registram automaticamente cada pagamento
- Função `register_stripe_payment()` calcula o próximo ciclo mantendo o mesmo dia do mês
- Atualiza `plan_limits` com as datas corretas

### 2. Cálculo do Ciclo
- Usa a data do último pagamento como referência
- Mantém o mesmo dia do mês (ex: pagamento dia 15, próxima cobrança dia 15)
- Lida com meses de diferentes tamanhos (ex: 31 de janeiro → 28 de fevereiro)

### 3. Exibição no Frontend
- `BillingCycleCard` mostra informações precisas baseadas em dados reais
- Dashboard usa `StripePaymentService` para métricas corretas
- Fallback para `plan_limits` quando não há dados de pagamento

## Benefícios

✅ **Precisão**: Ciclo baseado em pagamentos reais, não estimativas
✅ **Automação**: Atualização automática via webhooks
✅ **Consistência**: Mesmo dia do mês mantido entre ciclos
✅ **Fallback**: Funciona mesmo sem dados de pagamento históricos
✅ **Performance**: Índices otimizados para consultas rápidas

## Estrutura da Tabela `stripe_payments`

```sql
stripe_payments (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  stripe_payment_intent_id TEXT UNIQUE,
  stripe_subscription_id TEXT,
  stripe_customer_id TEXT,
  amount_cents INTEGER,
  currency TEXT DEFAULT 'brl',
  status TEXT,
  plan_name TEXT,
  billing_period TEXT DEFAULT 'monthly',
  payment_date TIMESTAMP WITH TIME ZONE,
  period_start TIMESTAMP WITH TIME ZONE,
  period_end TIMESTAMP WITH TIME ZONE,
  next_billing_date TIMESTAMP WITH TIME ZONE,
  stripe_metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
)
```

## Funções Principais

- `calculate_next_billing_date()` - Calcula próxima cobrança mantendo o dia
- `register_stripe_payment()` - Registra pagamento e atualiza ciclo
- `get_last_stripe_payment()` - Obtém último pagamento de um usuário

## Integração com Componentes Existentes

- `DashboardNew.tsx` - Usa métricas baseadas em dados reais
- `SubscriptionPage.tsx` - Mostra informações precisas de cobrança
- `PlanLimitsCard.tsx` - Sincronizado com dados de pagamento

## Monitoramento

- Logs detalhados nos webhooks
- Função de teste para validar implementação
- Métricas de qualidade dos dados nos processadores