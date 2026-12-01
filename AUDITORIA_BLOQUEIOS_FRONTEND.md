# Auditoria de Bloqueios no Frontend

**Data**: 21/02/2026  
**Status**: ⚠️ CRÍTICO - Sistema de limites NÃO está bloqueando corretamente

---

## 📋 Resumo Executivo

A infraestrutura SQL de limites está 100% funcional (triggers, funções, contadores), mas o **frontend NÃO está usando essas verificações corretamente**. Resultado: usuários podem ultrapassar limites do plano sem bloqueio real.

---

## 🔍 Análise Detalhada por Tipo de Bloqueio

### 1. ✅ AGENDAMENTOS - Parcialmente Implementado

#### Onde está implementado:
- **`src/hooks/useAppointments.tsx`** (linha 154-167)
  - Função `createAppointment` chama `checkCanCreateAppointment` do middleware
  - Se retornar `false`, mostra erro e não cria o agendamento
  
- **`src/components/PublicBooking.tsx`** (linha 545-567)
  - Função `checkPlanLimits` chama `can_create_appointment` do banco
  - Verifica limites antes de criar agendamento público
  - Se retornar `false`, mostra toast e bloqueia criação

#### ❌ Problema Identificado:
O middleware `checkCanCreateAppointment` **só verifica atraso de pagamento**, NÃO verifica limites de uso!

```typescript
// src/middleware/serviceBlockingMiddleware.tsx
export async function canCreateAppointment(userId: string): Promise<boolean> {
  const access = await checkServiceAccess(userId, 'appointment');
  
  if (access.blocked) {
    // Só bloqueia por ATRASO, não por limite atingido!
    toast.error('Agendamentos bloqueados por atraso no pagamento...');
    return false;
  }
  
  return true;
}
```

A função `checkServiceAccess` chama `check_service_access` do banco, que **não existe mais** (foi substituída pelas novas funções de limites).

#### ✅ Solução:
O `PublicBooking.tsx` está correto - usa `can_create_appointment` do banco que verifica limites. Mas o `useAppointments.tsx` precisa ser corrigido para usar a mesma função.

---

### 2. ❌ SERVIÇOS - NÃO Implementado

#### Onde deveria estar:
- **`src/hooks/useProfessional.tsx`** (linha 186-227)
  - Função `createService` **NÃO tem verificação de limites**
  - Cria serviço direto sem checar `can_create_service`

#### Código atual:
```typescript
const createService = async (serviceData: Partial<Service>) => {
  // ❌ NENHUMA verificação de limite aqui!
  
  const { data: newService, error } = await supabasePublic
    .from('services')
    .insert([{
      professional_id: professional.id,
      name: serviceData.name,
      // ...
    }])
    .select()
    .single();
  
  // ...
}
```

#### ✅ Solução Necessária:
Adicionar verificação antes do insert:
```typescript
// Verificar se pode criar serviço
const { data: canCreate, error: limitError } = await supabase.rpc('can_create_service', {
  p_user_id: professional.user_id
});

if (!canCreate) {
  toast.error('Limite de serviços atingido para seu plano.');
  return;
}
```

---

### 3. ❌ PAGAMENTOS - Parcialmente Implementado

#### Onde está implementado:
- **`src/api/stripe/create-payment-intent.ts`** (linha 24-27)
  - Chama `can_process_payment` do banco
  - **MAS**: só verifica, não bloqueia de fato!

#### Código atual:
```typescript
if (userId) {
  const { data: canProcess, error } = await supabase.rpc('can_process_payment', {
    user_uuid: userId
  });
  
  // ❌ NÃO FAZ NADA com o resultado!
  // Continua processando mesmo se canProcess = false
}
```

#### ❌ Problema:
A verificação existe mas **não bloqueia** - o código continua executando independente do resultado.

#### ✅ Solução Necessária:
```typescript
if (userId) {
  const { data: canProcess, error } = await supabase.rpc('can_process_payment', {
    user_uuid: userId
  });
  
  if (!canProcess) {
    return NextResponse.json(
      { error: 'Limite de pagamentos atingido para seu plano.' },
      { status: 403 }
    );
  }
}
```

#### Outros locais que processam pagamento:
- `supabase/functions/mercadopago-webhook/index.ts` - ❌ Sem verificação
- `supabase/functions/mercadopago-payment/index.ts` - ❌ Sem verificação
- Webhooks PagBank, PagSeguro, Stripe - ❌ Sem verificação

---

### 4. ❌ MENSAGENS WHATSAPP - NÃO Implementado

#### Busca realizada:
Nenhum arquivo usa `can_send_whatsapp_message` ou `canSendWhatsAppMessage` do middleware.

#### Locais que enviam WhatsApp:
- `src/hooks/useWhatsAppIntegration.tsx` - ❌ Sem verificação de limites
- `src/components/PublicBooking.tsx` - ❌ Sem verificação antes de enviar
- Workflows n8n - ❌ Sem verificação

#### ✅ Solução Necessária:
Adicionar verificação em `useWhatsAppIntegration.tsx`:
```typescript
const sendConfirmation = async (appointmentData: any) => {
  // Verificar limite antes de enviar
  const { data: canSend } = await supabase.rpc('can_send_whatsapp_message', {
    p_user_id: professionalUserId
  });
  
  if (!canSend) {
    return { 
      success: false, 
      error: 'LIMIT_REACHED',
      message: 'Limite de mensagens WhatsApp atingido' 
    };
  }
  
  // Enviar mensagem...
}
```

---

## 📊 Tabela Resumo de Status

| Tipo | Função SQL Existe? | Frontend Verifica? | Bloqueia de Fato? | Status |
|------|-------------------|-------------------|-------------------|--------|
| **Agendamentos** | ✅ `can_create_appointment` | ⚠️ Parcial (só PublicBooking) | ⚠️ Parcial | 🟡 PARCIAL |
| **Serviços** | ✅ `can_create_service` | ❌ Não | ❌ Não | 🔴 CRÍTICO |
| **Pagamentos** | ✅ `can_process_payment` | ⚠️ Verifica mas não bloqueia | ❌ Não | 🔴 CRÍTICO |
| **WhatsApp** | ❌ Não existe | ❌ Não | ❌ Não | 🔴 CRÍTICO |

---

## 🚨 Problemas Críticos Identificados

### 1. Middleware `serviceBlockingMiddleware.tsx` está OBSOLETO
- Chama função `check_service_access` que **não existe mais** no banco
- Só verifica atraso de pagamento, não limites de uso
- Precisa ser reescrito para usar as novas funções SQL

### 2. Função `can_send_whatsapp_message` NÃO EXISTE no banco
- O script SQL não criou essa função
- Precisa ser criada seguindo o padrão das outras

### 3. Verificações existem mas NÃO BLOQUEIAM
- `create-payment-intent.ts` verifica mas não age
- Webhooks de pagamento não verificam nada
- Envio de WhatsApp não verifica nada

---

## ✅ Plano de Correção Prioritário

### FASE 1: Corrigir Infraestrutura SQL (URGENTE)
1. ✅ Criar função `can_send_whatsapp_message` no banco
2. ✅ Adicionar coluna `whatsapp_messages_used` em `plan_limits`
3. ✅ Criar triggers para incrementar/decrementar contador WhatsApp
4. ✅ Atualizar função `get_plan_limits_status` para incluir WhatsApp

### FASE 2: Corrigir Frontend - Agendamentos (ALTA)
1. Reescrever `serviceBlockingMiddleware.tsx` para usar funções SQL corretas
2. Atualizar `useAppointments.tsx` para usar `can_create_appointment` do banco
3. Garantir que TODOS os pontos de criação de agendamento verificam limites

### FASE 3: Implementar Bloqueio de Serviços (ALTA)
1. Adicionar verificação em `useProfessional.tsx` → `createService`
2. Mostrar mensagem clara quando limite for atingido
3. Testar criação de serviços com limite atingido

### FASE 4: Implementar Bloqueio de Pagamentos (MÉDIA)
1. Corrigir `create-payment-intent.ts` para BLOQUEAR quando limite atingido
2. Adicionar verificação em todos os webhooks de pagamento
3. Criar trigger para incrementar `payments_used` quando pagamento confirmado

### FASE 5: Implementar Bloqueio de WhatsApp (MÉDIA)
1. Adicionar verificação em `useWhatsAppIntegration.tsx`
2. Adicionar verificação nos workflows n8n (se possível)
3. Criar trigger para incrementar contador quando mensagem enviada

---

## 📝 Notas Técnicas

### Funções SQL Disponíveis (já criadas):
- ✅ `can_create_appointment(p_user_id UUID)` → BOOLEAN
- ✅ `can_create_service(p_user_id UUID)` → BOOLEAN
- ✅ `can_process_payment(p_user_id UUID)` → BOOLEAN
- ✅ `get_plan_limits_status(p_user_id UUID)` → JSON
- ✅ `increment_appointments_used()` → TRIGGER
- ✅ `increment_services_used()` → TRIGGER
- ✅ `decrement_appointments_used()` → TRIGGER
- ✅ `decrement_services_used()` → TRIGGER

### Funções SQL Faltando:
- ❌ `can_send_whatsapp_message(p_user_id UUID)` → BOOLEAN (existe em script antigo mas não foi executada)
- ❌ `increment_whatsapp_used()` → TRIGGER
- ❌ Trigger para incrementar `payments_used` quando pagamento confirmado

**NOTA**: A função `can_send_whatsapp_message` existe no arquivo `create_service_blocking_system.sql` mas NÃO foi incluída no script `FIX_PLAN_LIMITS_INFRASTRUCTURE.sql` que foi executado.

### Colunas em `plan_limits`:
- ✅ `appointments_limit` / `appointments_used`
- ✅ `services_limit` / `services_used`
- ✅ `payments_limit` / `payments_used`
- ⚠️ `whatsapp_messages_limit` existe / `whatsapp_messages_used` existe

---

## 🎯 Próximos Passos Recomendados

1. **IMEDIATO**: Criar função SQL `can_send_whatsapp_message` e triggers
2. **URGENTE**: Corrigir `serviceBlockingMiddleware.tsx` para usar funções corretas
3. **ALTA**: Implementar bloqueio real em `createService` e `create-payment-intent`
4. **MÉDIA**: Adicionar verificações em todos os webhooks de pagamento
5. **BAIXA**: Adicionar verificações nos workflows n8n

---

**Conclusão**: A infraestrutura SQL está pronta, mas o frontend precisa de correções urgentes para realmente bloquear ações quando limites forem atingidos.
