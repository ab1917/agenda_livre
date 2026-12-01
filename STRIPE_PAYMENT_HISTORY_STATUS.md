# Status do Sistema de Histórico de Pagamentos do Stripe

## 📊 Situação Atual

### ✅ O que já existe:
1. **Tabela `plan_limits`**: Sistema atual funcionando com 20 registros
2. **Tabela `stripe_payments`**: Criada e acessível, mas vazia (0 registros)
3. **Tabela `payment_history`**: Existe como alternativa
4. **Componente `PaymentHistory.tsx`**: Implementado e funcional
5. **Serviço `StripePaymentService.ts`**: Implementado com lógica de cálculo
6. **Webhook handler**: `stripe-webhook-payment-handler/index.ts` implementado

### ❌ O que precisa ser criado:
1. **Funções SQL**: Nenhuma das funções RPC foi criada ainda
2. **Lógica de cobrança**: Função `calculate_next_billing_date` não existe
3. **Registro de pagamentos**: Função `register_stripe_payment` não existe
4. **Consultas de histórico**: Função `get_user_payment_history` não existe

## 🎯 Problema Principal

A **lógica de cobrança baseada no mesmo dia do mês** não está funcionando porque as funções SQL não foram criadas no banco de dados. O sistema atual usa apenas a tabela `plan_limits` sem considerar o histórico real de pagamentos do Stripe.

### Exemplo do problema:
- **Sistema atual**: Se um usuário se inscreveu dia 15, a próxima cobrança é sempre calculada como "15 do próximo mês"
- **Sistema desejado**: Se o último pagamento foi dia 31 de janeiro, a próxima cobrança deve ser dia 28 de fevereiro (ajustando para meses com menos dias)

## 🔧 Arquivos Criados para Solução

### 1. Scripts SQL
- `setup_stripe_payment_history.sql` - Setup completo do sistema
- `create_stripe_functions_only.sql` - Apenas as funções essenciais
- `CREATE_STRIPE_PAYMENTS_TABLE.sql` - Tabela principal (já existe)
- `CREATE_STRIPE_PAYMENT_FUNCTIONS.sql` - Funções auxiliares

### 2. Scripts de Teste
- `test_billing_cycle_edge_cases.cjs` - Testa casos edge (31 jan → 28 fev)
- `test_stripe_payments_integration.cjs` - Teste de integração
- `create_functions_simple.cjs` - Verificação do status

### 3. Scripts de Migração
- `migrate_plan_limits_to_stripe_payments.cjs` - Migra dados existentes
- `execute_stripe_setup.cjs` - Executa setup automaticamente

## 🚀 Próximos Passos

### Passo 1: Criar as Funções SQL
**CRÍTICO**: Execute um dos scripts SQL no Supabase Dashboard:

```sql
-- Opção 1: Setup completo (recomendado)
-- Execute: setup_stripe_payment_history.sql

-- Opção 2: Apenas funções essenciais
-- Execute: create_stripe_functions_only.sql
```

**Como executar:**
1. Acesse: https://supabase.com/dashboard/project/[seu-projeto]/sql
2. Cole o conteúdo do arquivo SQL
3. Clique em "Run"

### Passo 2: Testar a Lógica de Cobrança
```bash
# Após criar as funções, teste os casos edge:
node test_billing_cycle_edge_cases.cjs
```

**Casos testados:**
- 31 de janeiro → 28 de fevereiro (ano não bissexto)
- 31 de janeiro → 29 de fevereiro (ano bissexto)
- 30 de janeiro → 28 de fevereiro
- 15 de janeiro → 15 de fevereiro (caso normal)
- Pagamentos anuais com ajuste de ano bissexto

### Passo 3: Migrar Dados Existentes
```bash
# Migrar dados da plan_limits para stripe_payments:
node migrate_plan_limits_to_stripe_payments.cjs
```

### Passo 4: Configurar Webhook do Stripe
1. No dashboard do Stripe: **Developers** > **Webhooks**
2. Adicionar endpoint: `https://seu-projeto.supabase.co/functions/v1/stripe-webhook-payment-handler`
3. Selecionar eventos:
   - `payment_intent.succeeded`
   - `invoice.payment_succeeded`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`

### Passo 5: Atualizar Componentes React
O componente `PaymentHistory.tsx` já está preparado, mas pode precisar de ajustes após as funções serem criadas.

## 🧪 Casos de Teste da Lógica de Cobrança

### Cenários Edge Implementados:
1. **Mês com 31 dias → Mês com 28 dias**
   - 31/01/2025 → 28/02/2025 ✅
   
2. **Mês com 31 dias → Mês com 29 dias (bissexto)**
   - 31/01/2024 → 29/02/2024 ✅
   
3. **Mês com 30 dias → Mês com 28 dias**
   - 30/01/2025 → 28/02/2025 ✅
   
4. **Casos normais**
   - 15/01/2025 → 15/02/2025 ✅
   
5. **Pagamentos anuais**
   - 29/02/2024 → 28/02/2025 ✅

### Algoritmo Implementado:
```sql
-- Extrair dia do último pagamento
payment_day := EXTRACT(DAY FROM last_payment_date);

-- Calcular próximo mês/ano
next_billing := last_payment_date + INTERVAL '1 month';

-- Ajustar para o mesmo dia, considerando limite do mês
last_day_of_month := EXTRACT(DAY FROM (DATE_TRUNC('month', next_billing) + INTERVAL '1 month - 1 day'));
adjusted_day := LEAST(payment_day, last_day_of_month);

-- Construir data final
next_billing := MAKE_DATE(target_year, target_month, adjusted_day);
```

## 📋 Estrutura do Sistema

### Fluxo de Dados:
```
Stripe Webhook → Edge Function → register_stripe_payment() → stripe_payments table → plan_limits update
                                                                     ↓
PaymentHistory Component ← get_user_payment_history() ← stripe_payments table
                                                                     ↓
BillingCycle Component ← get_last_stripe_payment() ← stripe_payments table
```

### Tabelas Principais:
- `stripe_payments` - Histórico completo de pagamentos
- `plan_limits` - Sistema atual (mantido para compatibilidade)
- `stripe_webhook_logs` - Auditoria de webhooks

### Funções Principais:
- `calculate_next_billing_date()` - Calcula próxima cobrança
- `register_stripe_payment()` - Registra pagamento via webhook
- `get_last_stripe_payment()` - Último pagamento do usuário
- `get_user_payment_history()` - Histórico paginado

## ⚠️ Pontos de Atenção

1. **Compatibilidade**: O sistema mantém a tabela `plan_limits` funcionando
2. **Performance**: Índices otimizados para consultas frequentes
3. **Segurança**: RLS habilitado, usuários só veem seus próprios dados
4. **Auditoria**: Logs de webhook para troubleshooting
5. **Fallback**: Se não há dados de pagamento, usa `plan_limits`

## 🎉 Benefícios Após Implementação

✅ **Precisão**: Ciclo baseado em pagamentos reais do Stripe
✅ **Automação**: Atualização automática via webhooks
✅ **Consistência**: Mesmo dia do mês mantido entre ciclos
✅ **Flexibilidade**: Suporte a pagamentos mensais e anuais
✅ **Auditoria**: Histórico completo de todas as transações
✅ **Performance**: Consultas otimizadas com índices apropriados

## 🔗 Arquivos de Referência

- **Design**: `.kiro/specs/stripe-payment-history/design.md`
- **Requirements**: `.kiro/specs/stripe-payment-history/requirements.md`
- **Implementação**: `IMPLEMENTACAO_CICLO_COBRANCA_RESUMO.md`
- **Componente**: `src/components/PaymentHistory.tsx`
- **Serviço**: `src/services/StripePaymentService.ts`
- **Webhook**: `supabase/functions/stripe-webhook-payment-handler/index.ts`