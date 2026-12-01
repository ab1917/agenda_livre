# 🔧 CORREÇÃO DO WEBHOOK - Passo a Passo

## Objetivo: Fazer o webhook lançar erro quando renovação de ciclo falhar

---

## 📝 MODIFICAÇÕES NECESSÁRIAS

### Arquivo: `supabase/functions/stripe-webhook-enhanced/renew-cycle.ts`

---

## 🔴 PROBLEMA ATUAL

```typescript
// Linha 48-51 (aproximadamente)
if (insertError) {
  console.error('Erro ao criar novo ciclo:', insertError);
  return false;  // ❌ PROBLEMA: Retorna false mas não lança erro
}
```

**Consequência**:
- Webhook não detecta falha
- Retorna sucesso (200) para o Stripe
- Stripe marca evento como processado
- Evento não é reenviado
- Ciclo não é renovado
- Cliente vê "pagamento em atraso"

---

## ✅ SOLUÇÃO

### 1. Modificar para Lançar Erro

```typescript
// Linha 48-51 (aproximadamente)
if (insertError) {
  console.error('❌ [RENEW] Erro ao criar novo ciclo:', insertError);
  console.error('❌ [RENEW] Detalhes:', {
    userId: params.userId,
    planId: params.planId,
    periodStart: params.periodStart.toISOString(),
    periodEnd: params.periodEnd.toISOString(),
    error: insertError
  });
  throw new Error(`Falha ao criar ciclo: ${insertError.message}`);  // ✅ LANÇA ERRO
}
```

**Benefícios**:
- ✅ Webhook detecta falha
- ✅ Retorna erro 500 para o Stripe
- ✅ Stripe reenvia evento automaticamente
- ✅ Problema é corrigido na próxima tentativa

### 2. Adicionar Logs Detalhados

Adicionar no início da função `renewBillingCycle`:

```typescript
export async function renewBillingCycle(
  supabase: SupabaseClient,
  params: RenewCycleParams
): Promise<boolean> {
  try {
    console.log('🔄 [RENEW] ========================================');
    console.log('🔄 [RENEW] Iniciando renovação de ciclo');
    console.log('🔄 [RENEW] User ID:', params.userId);
    console.log('🔄 [RENEW] Plan ID:', params.planId);
    console.log('🔄 [RENEW] Período:', params.periodStart.toISOString(), '→', params.periodEnd.toISOString());
    console.log('🔄 [RENEW] ========================================');

    // ... resto do código
```

Adicionar após buscar plano:

```typescript
if (planError || !plan) {
  console.error('❌ [RENEW] Erro ao buscar limites do plano:', planError);
  throw new Error(`Plano não encontrado: ${planError?.message || 'Unknown error'}`);
}

console.log('✅ [RENEW] Limites do plano encontrados:', {
  appointments_limit: plan.appointments_limit,
  whatsapp_messages_limit: plan.whatsapp_messages_limit,
  services_limit: plan.services_limit,
  clients_limit: plan.clients_limit
});
```

Adicionar após buscar profissional:

```typescript
if (!professional) {
  console.error('❌ [RENEW] Profissional não encontrado para user_id:', params.userId);
  throw new Error('Profissional não encontrado');
}

console.log('✅ [RENEW] Profissional encontrado:', professional.id);
```

Adicionar após buscar contagens:

```typescript
console.log('✅ [RENEW] Contagens atuais:', {
  services: servicesCount || 0,
  clients: clientsCount || 0
});
```

Adicionar após criar ciclo:

```typescript
console.log('✅ [RENEW] Novo ciclo criado com sucesso!');
console.log('✅ [RENEW] ID do ciclo:', newCycle.id);
console.log('✅ [RENEW] Período:', params.periodStart.toISOString(), '→', params.periodEnd.toISOString());
console.log('✅ [RENEW] Contadores resetados:', {
  appointments_used: 0,
  whatsapp_messages_used: 0,
  services_used: servicesCount || 0,
  clients_used: clientsCount || 0
});
console.log('✅ [RENEW] ========================================');
```

### 3. Implementar Idempotency

Adicionar ANTES de criar novo ciclo:

```typescript
// 3. Verificar se já existe ciclo para este período (idempotency)
console.log('🔍 [RENEW] Verificando se ciclo já existe...');

const { data: existingCycle, error: checkError } = await supabase
  .from('plan_limits')
  .select('id, current_period_start, current_period_end')
  .eq('user_id', params.userId)
  .eq('current_period_start', params.periodStart.toISOString())
  .single();

if (checkError && checkError.code !== 'PGRST116') {
  console.error('❌ [RENEW] Erro ao verificar ciclo existente:', checkError);
  throw new Error(`Erro ao verificar ciclo: ${checkError.message}`);
}

if (existingCycle) {
  console.log('ℹ️ [RENEW] Ciclo já existe (idempotency):', existingCycle.id);
  console.log('ℹ️ [RENEW] Período:', existingCycle.current_period_start, '→', existingCycle.current_period_end);
  console.log('✅ [RENEW] Pulando criação (já processado)');
  return true;
}

console.log('✅ [RENEW] Nenhum ciclo existente encontrado, criando novo...');

// 4. Criar novo registro em plan_limits com contadores resetados
```

---

## 📋 CÓDIGO COMPLETO MODIFICADO

```typescript
export async function renewBillingCycle(
  supabase: SupabaseClient,
  params: RenewCycleParams
): Promise<boolean> {
  try {
    console.log('🔄 [RENEW] ========================================');
    console.log('🔄 [RENEW] Iniciando renovação de ciclo');
    console.log('🔄 [RENEW] User ID:', params.userId);
    console.log('🔄 [RENEW] Plan ID:', params.planId);
    console.log('🔄 [RENEW] Período:', params.periodStart.toISOString(), '→', params.periodEnd.toISOString());
    console.log('🔄 [RENEW] ========================================');

    // 1. Buscar limites do plano
    const { data: plan, error: planError } = await supabase
      .from('plans')
      .select('appointments_limit, whatsapp_messages_limit, services_limit, clients_limit')
      .eq('id', params.planId)
      .single();

    if (planError || !plan) {
      console.error('❌ [RENEW] Erro ao buscar limites do plano:', planError);
      throw new Error(`Plano não encontrado: ${planError?.message || 'Unknown error'}`);
    }
    
    console.log('✅ [RENEW] Limites do plano encontrados:', {
      appointments_limit: plan.appointments_limit,
      whatsapp_messages_limit: plan.whatsapp_messages_limit,
      services_limit: plan.services_limit,
      clients_limit: plan.clients_limit
    });

    // 2. Buscar contagens atuais de serviços e clientes (não resetam)
    const { data: professional } = await supabase
      .from('professionals')
      .select('id')
      .eq('user_id', params.userId)
      .single();

    if (!professional) {
      console.error('❌ [RENEW] Profissional não encontrado para user_id:', params.userId);
      throw new Error('Profissional não encontrado');
    }
    
    console.log('✅ [RENEW] Profissional encontrado:', professional.id);

    const { count: servicesCount } = await supabase
      .from('services')
      .select('*', { count: 'exact', head: true })
      .eq('professional_id', professional.id);

    const { count: clientsCount } = await supabase
      .from('clients')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', params.userId);
    
    console.log('✅ [RENEW] Contagens atuais:', {
      services: servicesCount || 0,
      clients: clientsCount || 0
    });

    // 3. Verificar se já existe ciclo para este período (idempotency)
    console.log('🔍 [RENEW] Verificando se ciclo já existe...');
    
    const { data: existingCycle, error: checkError } = await supabase
      .from('plan_limits')
      .select('id, current_period_start, current_period_end')
      .eq('user_id', params.userId)
      .eq('current_period_start', params.periodStart.toISOString())
      .single();

    if (checkError && checkError.code !== 'PGRST116') {
      console.error('❌ [RENEW] Erro ao verificar ciclo existente:', checkError);
      throw new Error(`Erro ao verificar ciclo: ${checkError.message}`);
    }

    if (existingCycle) {
      console.log('ℹ️ [RENEW] Ciclo já existe (idempotency):', existingCycle.id);
      console.log('ℹ️ [RENEW] Período:', existingCycle.current_period_start, '→', existingCycle.current_period_end);
      console.log('✅ [RENEW] Pulando criação (já processado)');
      return true;
    }
    
    console.log('✅ [RENEW] Nenhum ciclo existente encontrado, criando novo...');

    // 4. Criar novo registro em plan_limits com contadores resetados
    const { data: newCycle, error: insertError } = await supabase
      .from('plan_limits')
      .insert({
        user_id: params.userId,
        plan_id: params.planId,
        current_period_start: params.periodStart.toISOString(),
        current_period_end: params.periodEnd.toISOString(),
        // Resetar contadores de uso do ciclo
        appointments_used: 0,
        whatsapp_messages_used: 0,
        // Manter contagens totais
        services_used: servicesCount || 0,
        clients_used: clientsCount || 0,
        // Limites do plano
        appointments_limit: plan.appointments_limit,
        whatsapp_messages_limit: plan.whatsapp_messages_limit,
        services_limit: plan.services_limit,
        clients_limit: plan.clients_limit,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select('id')
      .single();

    if (insertError) {
      console.error('❌ [RENEW] Erro ao criar novo ciclo:', insertError);
      console.error('❌ [RENEW] Detalhes:', {
        userId: params.userId,
        planId: params.planId,
        periodStart: params.periodStart.toISOString(),
        periodEnd: params.periodEnd.toISOString(),
        error: insertError
      });
      throw new Error(`Falha ao criar ciclo: ${insertError.message}`);
    }

    console.log('✅ [RENEW] Novo ciclo criado com sucesso!');
    console.log('✅ [RENEW] ID do ciclo:', newCycle.id);
    console.log('✅ [RENEW] Período:', params.periodStart.toISOString(), '→', params.periodEnd.toISOString());
    console.log('✅ [RENEW] Contadores resetados:', {
      appointments_used: 0,
      whatsapp_messages_used: 0,
      services_used: servicesCount || 0,
      clients_used: clientsCount || 0
    });
    console.log('✅ [RENEW] ========================================');
    
    return true;

  } catch (error) {
    console.error('❌ [RENEW] Erro ao renovar ciclo de cobrança:', error);
    console.error('❌ [RENEW] Stack trace:', error.stack);
    throw error; // Re-lançar erro para webhook detectar
  }
}
```

---

## 🚀 DEPLOY

### 1. Fazer Deploy da Função

```bash
cd supabase/functions/stripe-webhook-enhanced
supabase functions deploy stripe-webhook-enhanced
```

### 2. Verificar Logs

```bash
supabase functions logs stripe-webhook-enhanced --tail
```

### 3. Testar com Evento de Teste

No Stripe Dashboard:
1. Acesse: https://dashboard.stripe.com/test/webhooks
2. Selecione seu webhook
3. Clique em "Send test webhook"
4. Escolha evento: `invoice.payment_succeeded`
5. Enviar

### 4. Verificar Logs no Supabase

Procure por:
- `🔄 [RENEW] Iniciando renovação de ciclo`
- `✅ [RENEW] Novo ciclo criado com sucesso!`
- Ou `❌ [RENEW] Erro ao criar novo ciclo:`

---

## ✅ VALIDAÇÃO

### Como Saber se Funcionou:

1. **Logs Detalhados**: Você verá todos os passos da renovação
2. **Erro Lançado**: Se falhar, webhook retornará 500
3. **Stripe Reenvia**: Evento será reenviado automaticamente
4. **Ciclo Criado**: Novo registro em `plan_limits` com datas corretas
5. **Cliente Feliz**: Não verá mais "pagamento em atraso"

### Teste Manual:

```bash
# Executar script de verificação
node investigate-webhook-issue.js

# Deve mostrar:
# ✅ Profissional tem stripe_customer_id
# ✅ Profissional tem stripe_subscription_id
# ✅ Ciclo em plan_limits com datas corretas
# ✅ Nenhum problema encontrado
```

---

## 📊 MONITORAMENTO

### Logs a Observar:

```
✅ Sucesso:
🔄 [RENEW] Iniciando renovação de ciclo
✅ [RENEW] Limites do plano encontrados
✅ [RENEW] Profissional encontrado
✅ [RENEW] Contagens atuais
✅ [RENEW] Nenhum ciclo existente encontrado
✅ [RENEW] Novo ciclo criado com sucesso!

❌ Falha:
🔄 [RENEW] Iniciando renovação de ciclo
❌ [RENEW] Erro ao criar novo ciclo
❌ [RENEW] Detalhes: {...}
```

### Alertas a Configurar:

- ⚠️ Webhook retornou 500 (erro)
- ⚠️ Stripe reenviou evento 3+ vezes
- ⚠️ Ciclo não foi criado após pagamento
- ⚠️ Cliente com status "active" mas sem plan_limits

---

## 🎯 RESULTADO ESPERADO

Após esta correção:

1. ✅ Webhook detecta falhas na renovação
2. ✅ Stripe reenvia evento automaticamente
3. ✅ Problema é corrigido sem intervenção manual
4. ✅ Cliente não vê "pagamento em atraso"
5. ✅ Não há mais assinaturas duplicadas
6. ✅ Sistema funciona de forma confiável

---

**Última atualização**: 23/02/2026 20:00  
**Prioridade**: 🔴 CRÍTICA  
**Tempo estimado**: 30 minutos  
**Responsável**: Desenvolvedor Backend
