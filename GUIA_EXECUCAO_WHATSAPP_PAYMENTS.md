# Guia de Execução - Complemento WhatsApp e Pagamentos

**Script**: `FIX_PLAN_LIMITS_WHATSAPP_PAYMENTS.sql`  
**Objetivo**: Adicionar função `can_send_whatsapp_message` e triggers de pagamento  
**Pré-requisito**: Script `FIX_PLAN_LIMITS_INFRASTRUCTURE.sql` já executado

---

## 📋 O que este script faz

1. ✅ Cria função `can_send_whatsapp_message(p_user_id UUID)` → BOOLEAN
2. ✅ Cria função `increment_whatsapp_used()` (preparada para uso futuro)
3. ✅ Cria triggers para incrementar/decrementar `payments_used` automaticamente
4. ✅ Atualiza `get_plan_limits_status` para incluir status WhatsApp com `can_send`

---

## 🚀 Como Executar

### Passo 1: Acessar Supabase SQL Editor
1. Acesse: https://supabase.com/dashboard/project/YOUR_PROJECT/sql
2. Clique em "New Query"

### Passo 2: Copiar e Colar o Script
1. Abra o arquivo `FIX_PLAN_LIMITS_WHATSAPP_PAYMENTS.sql`
2. Copie TODO o conteúdo
3. Cole no SQL Editor do Supabase

### Passo 3: Executar
1. Clique em "Run" ou pressione `Ctrl+Enter`
2. Aguarde a execução (deve levar ~2-3 segundos)

### Passo 4: Verificar Resultado
Você deve ver mensagens como:
```
NOTICE: === TESTANDO FUNÇÕES CRIADAS ===
NOTICE: ✓ Função can_send_whatsapp_message criada
NOTICE: ✓ Trigger trigger_increment_payments_used criado
NOTICE: ✓ Trigger trigger_decrement_payments_used criado
NOTICE: === VERIFICAÇÃO CONCLUÍDA ===
```

---

## ✅ Validação Pós-Execução

Execute estas queries para confirmar que tudo foi criado:

### 1. Verificar função WhatsApp
```sql
SELECT can_send_whatsapp_message('75903b29-41cc-4727-b67d-ecec944b191f');
-- Deve retornar: true ou false
```

### 2. Verificar triggers de pagamento
```sql
SELECT tgname, tgenabled 
FROM pg_trigger 
WHERE tgname IN ('trigger_increment_payments_used', 'trigger_decrement_payments_used');
-- Deve retornar 2 linhas
```

### 3. Testar get_plan_limits_status atualizado
```sql
SELECT get_plan_limits_status('75903b29-41cc-4727-b67d-ecec944b191f');
-- Deve retornar JSON com seção "whatsapp" incluindo "can_send"
```

---

## 📊 O que mudou

### Antes:
- ❌ Função `can_send_whatsapp_message` não existia
- ❌ Contador `payments_used` não era incrementado automaticamente
- ⚠️ `get_plan_limits_status` não incluía `can_send` para WhatsApp

### Depois:
- ✅ Função `can_send_whatsapp_message` criada e funcional
- ✅ Triggers incrementam/decrementam `payments_used` automaticamente quando status muda
- ✅ `get_plan_limits_status` retorna status completo incluindo WhatsApp

---

## 🔧 Triggers de Pagamento - Como Funcionam

### Incrementar (quando pagamento é confirmado):
```
appointments.payment_status: NULL/pending → 'approved' ou 'paid'
↓
Trigger: trigger_increment_payments_used
↓
plan_limits.payments_used += 1
```

### Decrementar (quando pagamento é cancelado/reembolsado):
```
appointments.payment_status: 'approved'/'paid' → 'cancelled' ou 'refunded'
↓
Trigger: trigger_decrement_payments_used
↓
plan_limits.payments_used -= 1 (mínimo 0)
```

---

## ⚠️ Notas Importantes

### Sobre WhatsApp:
- A função `increment_whatsapp_used()` foi criada mas **não tem trigger automático**
- Motivo: Não há tabela específica para log de mensagens WhatsApp
- Solução: O frontend deve chamar manualmente após enviar mensagem (implementaremos na FASE 5)

### Sobre Pagamentos:
- Os triggers funcionam automaticamente quando `payment_status` é atualizado
- Valores aceitos para incrementar: `'approved'`, `'paid'`
- Valores aceitos para decrementar: `'cancelled'`, `'refunded'`

---

## 🎯 Próximos Passos

Após executar este script, prosseguir com:
1. ✅ FASE 2: Corrigir `serviceBlockingMiddleware.tsx`
2. ✅ FASE 3: Implementar bloqueio em `createService`
3. ✅ FASE 4: Implementar bloqueio em `create-payment-intent`
4. ✅ FASE 5: Implementar bloqueio em `useWhatsAppIntegration`

---

**Status**: ⏳ Aguardando execução no Supabase
