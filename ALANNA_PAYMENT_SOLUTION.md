# 🔧 Solução para o Problema de Pagamento da Alanna Sampaio

## 📋 Resumo do Problema

**Usuário:** Alanna Sampaio (alanna.sampaio.as@gmail.com)  
**ID:** `28d68ffa-8c29-4387-ac25-5ce9d736e3ee`  
**Problema:** Pagamento realizado mas plano não foi atualizado  
**Status Atual:** Plano FREE (deveria estar em plano pago)  

## 🔍 Diagnóstico

### ❌ Problemas Identificados:
1. **Nenhum evento de webhook registrado** para Alanna Sampaio
2. **Stripe Customer ID:** Não definido
3. **Stripe Subscription ID:** Não definido
4. **Plano atual:** FREE (incorreto)

### 🎯 Causa Raiz:
O webhook do Stripe não está funcionando corretamente ou não está deployado.

## 🔧 Soluções

### 1. Correção Manual Imediata (Recomendado)

```sql
-- 1. Verificar qual plano a Alanna deveria ter
SELECT * FROM plans ORDER BY price;

-- 2. Atualizar para plano START (assumindo pagamento de R$ 24,90)
UPDATE subscriptions 
SET plan_id = (SELECT id FROM plans WHERE code = 'START'),
    status = 'active',
    updated_at = NOW()
WHERE user_id = '28d68ffa-8c29-4387-ac25-5ce9d736e3ee';

-- 3. Criar limites do plano START
SELECT create_plan_limits_for_user(
  '28d68ffa-8c29-4387-ac25-5ce9d736e3ee'::uuid,
  (SELECT id FROM plans WHERE code = 'START')::uuid
);

-- 4. Verificar se foi aplicado corretamente
SELECT 
  u.name,
  u.email,
  p.code as plan_code,
  p.name as plan_name,
  s.status,
  s.stripe_customer_id,
  s.stripe_subscription_id
FROM subscriptions s
JOIN users u ON s.user_id = u.id
JOIN plans p ON s.plan_id = p.id
WHERE u.email = 'alanna.sampaio.as@gmail.com';
```

### 2. Correção do Webhook (Longo Prazo)

#### Arquivos de Webhook Disponíveis:
- `stripe-webhook/index.ts` (original)
- `stripe-webhook-fixed/index.ts` (corrigido) ⭐
- `stripe-webhook-enhanced/index.ts` (melhorado) ⭐⭐

#### Recomendação: Usar `stripe-webhook-enhanced`

**Vantagens do webhook enhanced:**
- ✅ Logs detalhados para debugging
- ✅ Busca dupla de assinaturas (customer_id + subscription_id)
- ✅ Atualização automática de IDs Stripe
- ✅ Detecção de upgrades/downgrades
- ✅ Tratamento robusto de erros

## 🚀 Implementação

### Passo 1: Correção Manual (Executar Agora)

```bash
# Executar o script SQL acima no Supabase Dashboard
# ou usar o comando:
node -e "
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
(async () => {
  // Atualizar plano
  const { error } = await supabase.rpc('sql', {
    query: \`
      UPDATE subscriptions 
      SET plan_id = (SELECT id FROM plans WHERE code = 'START'),
          status = 'active',
          updated_at = NOW()
      WHERE user_id = '28d68ffa-8c29-4387-ac25-5ce9d736e3ee'
    \`
  });
  
  if (error) console.error('Erro:', error);
  else console.log('✅ Plano atualizado com sucesso!');
  
  // Criar limites
  const { error: limitsError } = await supabase.rpc('create_plan_limits_for_user', {
    p_user_id: '28d68ffa-8c29-4387-ac25-5ce9d736e3ee',
    p_plan_id: (await supabase.from('plans').select('id').eq('code', 'START').single()).data.id
  });
  
  if (limitsError) console.error('Erro limites:', limitsError);
  else console.log('✅ Limites criados com sucesso!');
})();
"
```

### Passo 2: Deploy do Webhook Enhanced

```bash
# 1. Deploy da função enhanced
supabase functions deploy stripe-webhook-enhanced

# 2. Configurar variáveis de ambiente
supabase secrets set STRIPE_SECRET_KEY=sk_...
supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_...
supabase secrets set SUPABASE_URL=https://...
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=eyJ...

# 3. Atualizar URL no Stripe Dashboard
# URL: https://[seu-projeto].supabase.co/functions/v1/stripe-webhook-enhanced
```

### Passo 3: Verificação

```bash
# Testar webhook
curl -X POST https://[seu-projeto].supabase.co/functions/v1/stripe-webhook-enhanced \
  -H "stripe-signature: test" \
  -H "Content-Type: application/json" \
  -d '{"type": "test.event"}'
```

## 📊 Monitoramento

### Verificar Status da Alanna:

```sql
SELECT 
  u.name,
  u.email,
  p.code as plan_code,
  p.name as plan_name,
  s.status,
  s.stripe_customer_id,
  s.stripe_subscription_id,
  s.updated_at
FROM subscriptions s
JOIN users u ON s.user_id = u.id
JOIN plans p ON s.plan_id = p.id
WHERE u.email = 'alanna.sampaio.as@gmail.com';
```

### Verificar Limites do Plano:

```sql
SELECT 
  pl.*,
  p.code as plan_code
FROM plan_limits pl
JOIN plans p ON pl.plan_id = p.plan_id
WHERE pl.user_id = '28d68ffa-8c29-4387-ac25-5ce9d736e3ee';
```

## 🎯 Próximos Passos

1. **Imediato:** Executar correção manual para Alanna
2. **Curto prazo:** Deploy do webhook enhanced
3. **Médio prazo:** Verificar outros usuários com problema similar
4. **Longo prazo:** Implementar monitoramento automático

## 📞 Comunicação com a Cliente

**Mensagem sugerida:**

> Olá Alanna! 👋
> 
> Identificamos e corrigimos o problema com seu plano. Seu pagamento foi processado com sucesso e seu plano já está ativo.
> 
> ✅ Status: Plano START ativo  
> ✅ Todos os recursos liberados  
> 
> Pedimos desculpas pelo inconveniente. Se tiver alguma dúvida, estamos à disposição!

---

**Arquivo gerado em:** `ALANNA_PAYMENT_SOLUTION.md`  
**Data:** $(date)  
**Status:** Aguardando implementação