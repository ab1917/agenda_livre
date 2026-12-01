# Levantamento - Sistema de Limites Existente

## Data: 21/02/2026

---

## 📊 RESUMO EXECUTIVO

O sistema JÁ TEM infraestrutura parcial para limites, mas está **INCOMPLETA** e **NÃO FUNCIONAL** para o propósito de monetização.

### Status Atual: 🟡 PARCIALMENTE IMPLEMENTADO

---

## ✅ O QUE JÁ EXISTE

### 1. Tabela `plan_limits` no Banco de Dados

**Estrutura Identificada:**
```sql
plan_limits (
  id UUID PRIMARY KEY,
  plan_id UUID,
  user_id UUID,
  appointments_limit INTEGER,
  appointments_used INTEGER,
  clients_limit INTEGER,
  services_limit INTEGER,
  whatsapp_messages_limit INTEGER,
  whatsapp_messages_used INTEGER,
  current_period_start TIMESTAMP,
  current_period_end TIMESTAMP,
  last_payment_date TIMESTAMP,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
)
```

✅ **Campos de Limites Existem**:
- `appointments_limit` / `appointments_used`
- `services_limit` (sem campo `_used`)
- `whatsapp_messages_limit` / `whatsapp_messages_used`
- `clients_limit` (sem campo `_used`)

### 2. Hook `usePlanLimits` (BÁSICO)

**Localização**: `src/hooks/usePlanLimits.tsx`

**Funcionalidade Atual**:
```typescript
- Busca planos da tabela plan_limits
- Verifica features booleanas (has_whatsapp_automation, etc.)
- NÃO verifica limites numéricos
- NÃO bloqueia ações
```

⚠️ **Problema**: Hook busca da tabela errada e não verifica limites de uso!

### 3. Middleware `serviceBlockingMiddleware`

**Localização**: `src/middleware/serviceBlockingMiddleware.tsx`

**Funcionalidade Atual**:
```typescript
- canCreateAppointment(userId)
- canProcessPayment(userId)
- canSendWhatsAppMessage(userId)
```

⚠️ **Problema**: Apenas verifica **atraso de pagamento**, NÃO verifica **limites de uso**!

**Código Atual**:
```typescript
export async function canCreateAppointment(userId: string): Promise<boolean> {
  const access = await checkServiceAccess(userId, 'appointment');
  
  if (access.blocked) {
    // Bloqueia apenas por ATRASO DE PAGAMENTO
    return false;
  }
  
  return true; // ❌ NÃO VERIFICA SE ATINGIU LIMITE DE AGENDAMENTOS!
}
```

### 4. Função SQL `can_create_appointment`

**Localização**: `create_service_blocking_system.sql`

**Código Atual**:
```sql
CREATE OR REPLACE FUNCTION can_create_appointment(user_uuid UUID)
RETURNS BOOLEAN
AS $$
BEGIN
    RETURN NOT is_subscription_blocked_by_overdue(user_uuid);
    -- ❌ Apenas verifica atraso, NÃO verifica limite!
END;
$$;
```

### 5. Contexto `SubscriptionContext`

**Localização**: `src/contexts/SubscriptionContext.tsx`

**Funcionalidades Existentes**:
```typescript
- canCreateAppointment(): boolean
- getRemainingAppointments(): number
- canSendWhatsAppMessage(count): boolean
- getRemainingWhatsAppMessages(): number
```

✅ **Bom**: Funções existem e retornam dados corretos
⚠️ **Problema**: Ninguém está USANDO essas funções para BLOQUEAR ações!

### 6. Componentes de Visualização

**Existem e Funcionam**:
- `PlanSummaryCard` - Mostra uso vs limite
- `PlanLimitAlert` - Mostra alertas de limite
- `BillingCycleSummary` - Mostra ciclo de cobrança

✅ **Visualização está OK**, mas falta **BLOQUEIO**!

---

## ❌ O QUE ESTÁ FALTANDO (CRÍTICO)

### 1. Verificação de Limites NÃO Está Implementada

**Problema**: As funções de verificação existem, mas:
- ❌ Não são chamadas antes de criar agendamento
- ❌ Não são chamadas antes de criar serviço
- ❌ Não são chamadas antes de processar pagamento
- ❌ Não bloqueiam a ação quando limite é atingido

### 2. Função SQL `can_create_appointment` Está Errada

**Atual**:
```sql
RETURN NOT is_subscription_blocked_by_overdue(user_uuid);
```

**Deveria Ser**:
```sql
-- Verificar atraso de pagamento
IF is_subscription_blocked_by_overdue(user_uuid) THEN
    RETURN FALSE;
END IF;

-- Verificar limite de agendamentos
SELECT appointments_used, appointments_limit
INTO v_used, v_limit
FROM plan_limits
WHERE user_id = user_uuid
AND NOW() BETWEEN current_period_start AND current_period_end;

-- Se limite = 0, é ilimitado
IF v_limit = 0 THEN
    RETURN TRUE;
END IF;

-- Verificar se atingiu o limite
RETURN v_used < v_limit;
```

### 3. Incremento de Uso NÃO Está Funcionando

**Problema**: Quando um agendamento é criado:
- ❌ `appointments_used` NÃO é incrementado automaticamente
- ❌ Não há trigger no banco
- ❌ Não há chamada manual no código

**Resultado**: Usuário pode criar infinitos agendamentos!

### 4. Limites de Serviços NÃO Têm Contador

**Problema**: 
- ✅ Existe `services_limit`
- ❌ NÃO existe `services_used`
- ❌ Não há como saber quantos serviços o usuário criou

### 5. Limites de Pagamentos NÃO Existem

**Problema**:
- ❌ Não existe campo `payments_limit`
- ❌ Não existe campo `payments_used`
- ❌ Landing page promete "10/100/400 pagamentos/mês" mas não está implementado

---

## 🔧 COMPONENTES QUE PRECISAM SER CORRIGIDOS

### 1. Função SQL `can_create_appointment`
**Status**: ❌ Implementada mas ERRADA
**Ação**: Reescrever para verificar limites

### 2. Middleware `serviceBlockingMiddleware`
**Status**: ⚠️ Parcial (só verifica atraso)
**Ação**: Adicionar verificação de limites

### 3. Hook `usePlanLimits`
**Status**: ❌ Busca tabela errada
**Ação**: Reescrever para buscar dados corretos

### 4. Tabela `plan_limits`
**Status**: ⚠️ Faltam campos
**Ação**: Adicionar `services_used`, `payments_limit`, `payments_used`

### 5. Triggers de Incremento
**Status**: ❌ Não existem
**Ação**: Criar triggers para incrementar contadores

### 6. Componentes de Criação
**Status**: ❌ Não verificam limites
**Ação**: Adicionar verificação antes de criar

---

## 📋 PLANO DE AÇÃO DETALHADO

### Fase 1: Corrigir Infraestrutura (URGENTE)

#### 1.1 Atualizar Tabela `plan_limits`
```sql
ALTER TABLE plan_limits 
ADD COLUMN IF NOT EXISTS services_used INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS payments_limit INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS payments_used INTEGER DEFAULT 0;
```

#### 1.2 Criar Função SQL Correta
```sql
CREATE OR REPLACE FUNCTION can_create_appointment(p_user_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
    v_used INTEGER;
    v_limit INTEGER;
BEGIN
    -- Verificar atraso de pagamento
    IF is_subscription_blocked_by_overdue(p_user_id) THEN
        RETURN FALSE;
    END IF;
    
    -- Buscar limites do período atual
    SELECT appointments_used, appointments_limit
    INTO v_used, v_limit
    FROM plan_limits
    WHERE user_id = p_user_id
    AND NOW() BETWEEN current_period_start AND current_period_end
    ORDER BY created_at DESC
    LIMIT 1;
    
    -- Se não encontrou, permitir (plano free default)
    IF v_limit IS NULL THEN
        RETURN TRUE;
    END IF;
    
    -- Se limite = 0, é ilimitado
    IF v_limit = 0 THEN
        RETURN TRUE;
    END IF;
    
    -- Verificar se ainda tem disponível
    RETURN COALESCE(v_used, 0) < v_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

#### 1.3 Criar Funções para Serviços e Pagamentos
```sql
CREATE OR REPLACE FUNCTION can_create_service(p_user_id UUID)
RETURNS BOOLEAN AS $$
-- Similar à função de agendamentos
$$;

CREATE OR REPLACE FUNCTION can_process_payment(p_user_id UUID)
RETURNS BOOLEAN AS $$
-- Similar à função de agendamentos
$$;
```

#### 1.4 Criar Triggers de Incremento
```sql
-- Trigger para incrementar appointments_used
CREATE OR REPLACE FUNCTION increment_appointments_used()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE plan_limits
    SET appointments_used = appointments_used + 1,
        updated_at = NOW()
    WHERE user_id = NEW.professional_id
    AND NOW() BETWEEN current_period_start AND current_period_end;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER after_appointment_insert
AFTER INSERT ON appointments
FOR EACH ROW
EXECUTE FUNCTION increment_appointments_used();
```

### Fase 2: Atualizar Código Frontend

#### 2.1 Corrigir Hook `usePlanLimits`
**Arquivo**: `src/hooks/usePlanLimits.tsx`

Reescrever para:
- Buscar dados corretos de `plan_limits` do usuário atual
- Retornar limites e uso atual
- Fornecer funções de verificação

#### 2.2 Atualizar Middleware
**Arquivo**: `src/middleware/serviceBlockingMiddleware.tsx`

Adicionar verificação de limites:
```typescript
export async function canCreateAppointment(userId: string): Promise<boolean> {
  // 1. Verificar atraso de pagamento
  const access = await checkServiceAccess(userId, 'appointment');
  if (access.blocked) {
    return false;
  }
  
  // 2. Verificar limite de uso (NOVO!)
  const { data, error } = await supabase.rpc('can_create_appointment', {
    p_user_id: userId
  });
  
  if (error || !data) {
    toast.error('Limite de agendamentos atingido. Faça upgrade do seu plano!');
    return false;
  }
  
  return true;
}
```

#### 2.3 Aplicar Verificações nos Componentes

**NewAppointmentPage.tsx**:
```typescript
const handleSubmit = async () => {
  // Verificar limite ANTES de criar
  const canCreate = await canCreateAppointment(user.id);
  if (!canCreate) {
    // Mostrar modal de upgrade
    return;
  }
  
  // Criar agendamento...
}
```

**ServiceManagement.tsx**:
```typescript
const handleCreateService = async () => {
  // Verificar limite ANTES de criar
  const canCreate = await canCreateService(user.id);
  if (!canCreate) {
    // Mostrar modal de upgrade
    return;
  }
  
  // Criar serviço...
}
```

### Fase 3: Componentes de UI

#### 3.1 Criar Modal de Upgrade
**Arquivo**: `src/components/PlanLimitReachedModal.tsx`

Mostrar quando limite é atingido:
- Uso atual vs limite
- Benefícios do próximo plano
- Botão de upgrade
- Comparação de planos

#### 3.2 Atualizar Alertas Existentes
- `PlanLimitAlert` - Adicionar CTA de upgrade
- `PlanSummaryCard` - Adicionar botão de upgrade quando próximo do limite

---

## 🎯 PRIORIZAÇÃO

### 🔴 CRÍTICO (Fazer AGORA)
1. ✅ Corrigir função SQL `can_create_appointment`
2. ✅ Criar triggers de incremento
3. ✅ Aplicar verificação em NewAppointmentPage
4. ✅ Adicionar campos faltantes na tabela

### 🟡 IMPORTANTE (Fazer esta semana)
5. ⚠️ Implementar verificação de serviços
6. ⚠️ Implementar verificação de pagamentos
7. ⚠️ Criar modal de upgrade
8. ⚠️ Atualizar middleware completo

### 🟢 DESEJÁVEL (Fazer próxima semana)
9. ⚪ Adicionar analytics de limites
10. ⚪ Criar relatório de uso
11. ⚪ Implementar alertas proativos (80% do limite)

---

## 💡 CONCLUSÃO

**Situação Atual**: 
- ✅ Infraestrutura de banco existe (70%)
- ✅ Componentes de visualização funcionam (100%)
- ❌ Verificação de limites NÃO funciona (0%)
- ❌ Bloqueio de ações NÃO funciona (0%)

**Ação Imediata**:
1. Corrigir função SQL `can_create_appointment`
2. Criar triggers de incremento
3. Aplicar verificação no frontend
4. Testar com usuário real

**Tempo Estimado**: 4-6 horas de desenvolvimento

**Impacto**: 🔴 CRÍTICO - Sistema está permitindo uso ilimitado para todos os usuários!

---

**Gerado em**: 21/02/2026  
**Autor**: Análise Técnica Kiro AI  
**Versão**: 1.0
