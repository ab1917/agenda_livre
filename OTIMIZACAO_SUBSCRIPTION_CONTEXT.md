# 🚀 Otimização do SubscriptionContext

## 🔍 Problema Identificado

**Carregamento sequencial** no `fetchSubscription()`:

```typescript
// 1. Buscar assinatura (aguarda)
const subscription = await supabase.from('subscriptions').select(...);

// 2. Se join falhar, buscar plano (aguarda novamente)
if (!planData) {
  const plan = await supabase.from('plans').select(...);
}

// 3. Buscar limites (aguarda)
const limits = await supabase.rpc('get_unified_dashboard_metrics', ...);

// 4. Buscar dados brutos (aguarda)
const rawLimits = await supabase.from('plan_limits').select(...);
```

**Tempo total**: ~800ms - 1.5s (4 queries sequenciais)

---

## ✅ Solução: Carregamento Paralelo

### Otimização 1: Buscar Subscription + Limits em Paralelo

```typescript
const fetchSubscription = async () => {
  if (!user) return;
  
  setIsLoading(true);
  setError(null);
  
  try {
    // Buscar tudo em paralelo
    const [subscriptionResult, limitsResult, rawLimitsResult] = await Promise.all([
      // Query 1: Subscription
      supabase
        .from('subscriptions')
        .select('id, plan_id, stripe_subscription_id, stripe_customer_id, status, current_period_end, cancel_at_period_end, plans(code, name, price)')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(1),
      
      // Query 2: Unified metrics (limites)
      supabase.rpc('get_unified_dashboard_metrics', { p_user_id: user.id }),
      
      // Query 3: Raw plan limits (fallback)
      supabase
        .from('plan_limits')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false })
        .limit(1)
    ]);
    
    // Processar resultados...
  } catch (error) {
    console.error('Erro ao buscar assinatura:', error);
  } finally {
    setIsLoading(false);
  }
};
```

**Tempo estimado**: ~300-500ms (queries em paralelo)

**Ganho**: 50-70% mais rápido ✅

---

### Otimização 2: Cache de Subscription no localStorage

```typescript
const [currentPlan, setCurrentPlan] = useState<PlanId>(() => {
  // Já implementado ✅
  const saved = localStorage.getItem('currentPlan') as PlanId | null;
  return saved || 'FREE';
});

// Adicionar cache de subscription completa
const [subscription, setSubscription] = useState<Subscription | null>(() => {
  const cached = localStorage.getItem('subscription');
  return cached ? JSON.parse(cached) : null;
});

// Persistir quando mudar
useEffect(() => {
  if (subscription) {
    localStorage.setItem('subscription', JSON.stringify(subscription));
  }
}, [subscription]);
```

**Benefício**: UI renderiza imediatamente com dados cacheados, atualiza em background

---

### Otimização 3: Debounce de fetchSubscription

```typescript
// Evitar múltiplas chamadas simultâneas
const fetchSubscriptionDebounced = useMemo(
  () => debounce(fetchSubscription, 300),
  [user]
);
```

---

## 📊 Impacto Esperado

| Métrica | Antes | Depois | Ganho |
|---------|-------|--------|-------|
| Tempo de carregamento | 800-1500ms | 300-500ms | 50-70% |
| Queries simultâneas | 1 por vez | 3 em paralelo | 3x |
| Flash de "FREE" | ✅ Sim | ❌ Não (cache) | UX melhor |
| Renderização inicial | Aguarda dados | Imediata (cache) | Instantânea |

---

## 🔧 Implementação

**Status**: ⏳ Pendente

**Arquivos a modificar**:
- `src/contexts/SubscriptionContext.tsx`

**Tempo estimado**: 15-20 minutos

**Risco**: Baixo (apenas otimização, não muda lógica)

---

## 🎯 Prioridade

**Média**: Cache de assets já resolve o problema principal (hard refresh)

**Benefício adicional**: Melhora UX no login (carregamento mais rápido)

**Recomendação**: Implementar quando houver tempo, não é urgente

---

**Data**: 18/03/2026  
**Status**: ⏳ Análise concluída, implementação pendente
