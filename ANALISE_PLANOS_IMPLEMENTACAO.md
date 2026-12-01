# Análise de Planos - Landing Page vs Implementação Real

## Data da Análise
**21 de Fevereiro de 2026**

---

## 📊 Resumo Executivo

Esta análise compara os recursos prometidos na landing page com o que está realmente implementado no código da aplicação. O objetivo é identificar gaps entre o marketing e a funcionalidade real.

---

## 🎯 Plano FREE

### Prometido na Landing Page
- ✅ 10 agendamentos/mês
- ✅ 3 serviços
- ✅ 10 pagamentos online/mês
- ✅ Agenda online
- ✅ WhatsApp - Confirmações
- ✅ Link de agendamento
- ❌ WhatsApp - Lembretes (explicitamente excluído)
- ❌ Relatórios avançados (explicitamente excluído)

### Implementado no Código
**Arquivo: `src/config/stripe.ts`**
```typescript
FREE: {
  price: 0,
  features: [
    'Até 10 agendamentos por mês',
    'Até 3 serviços',
    'Agenda online básica',
    'Link de agendamento',
    'WhatsApp - Confirmações',
    'Suporte por email'
  ]
}
```

### ⚠️ Gaps Identificados
1. **FALTA**: Limite de "10 pagamentos online/mês" não está explícito nas features do código
2. **FALTA**: Não há verificação de limites no código para bloquear após 10 agendamentos
3. **FALTA**: Não há verificação de limites para 3 serviços
4. **FALTA**: Sistema de contagem de pagamentos online não está implementado

### 🔍 Verificação de Bloqueios
- **Hook `usePaymentBlock`**: Apenas verifica atrasos de pagamento, NÃO verifica limites de uso
- **Hook `useSubscription`**: Tem funções `canCreateAppointment()` e `getRemainingAppointments()` mas dependem de `planLimits` do banco
- **Componente `ProtectedFeature`**: Apenas bloqueia por atraso de pagamento, NÃO por limite de uso

---

## 🚀 Plano START (R$ 24,90/mês)

### Prometido na Landing Page
- ✅ 100 agendamentos/mês
- ✅ 10 serviços
- ✅ 100 pagamentos/mês
- ✅ Agenda online
- ✅ WhatsApp - Confirmações
- ✅ WhatsApp - Lembretes
- ✅ Link personalizado
- ✅ Relatórios básicos
- ❌ Relatórios avançados (explicitamente excluído)

### Implementado no Código
**Arquivo: `src/config/stripe.ts`**
```typescript
START: {
  price: 24.90,
  stripePriceId: 'price_1RfWk0E6J8OSZPHghr0N7YMy',
  features: [
    'Até 100 agendamentos por mês',
    'Até 10 serviços',
    'Agenda online completa',
    'Link de agendamento personalizado',
    'WhatsApp - Confirmações e lembretes',
    'Relatórios básicos',
    'Suporte por email e chat'
  ]
}
```

### ⚠️ Gaps Identificados
1. **FALTA**: Limite de "100 pagamentos/mês" não está explícito
2. **FALTA**: Diferenciação entre "Relatórios básicos" e "Relatórios avançados" não está implementada
3. **FALTA**: "Link personalizado" - não há código que permita personalização de URL
4. **FALTA**: Sistema de lembretes do WhatsApp não está condicionado ao plano

---

## 💎 Plano PRO (R$ 79,90/mês)

### Prometido na Landing Page
- ✅ 400 agendamentos/mês
- ✅ 100 serviços
- ✅ 400 pagamentos/mês
- ✅ Agenda online completa
- ✅ WhatsApp - Confirmações
- ✅ WhatsApp - Lembretes
- ✅ WhatsApp - Reagendamentos
- ✅ WhatsApp - FAQ Automático
- ✅ Relatórios avançados + exportação
- ✅ Suporte prioritário

### Implementado no Código
**Arquivo: `src/config/stripe.ts`**
```typescript
PRO: {
  price: 79.90,
  stripePriceId: 'price_1RfWk0E6J8OSZPHgal89rE2W',
  features: [
    'Até 400 agendamentos por mês',
    'Até 100 serviços',
    'Agenda online avançada',
    'WhatsApp - Automação completa + FAQ',
    'Reagendamentos automáticos',
    'Relatórios avançados',
    'Exportação de dados',
    'Suporte prioritário'
  ]
}
```

### ⚠️ Gaps Identificados
1. **FALTA**: Limite de "400 pagamentos/mês" não está explícito
2. **FALTA**: "WhatsApp - Reagendamentos" não está implementado como funcionalidade separada
3. **FALTA**: "WhatsApp - FAQ Automático" não está implementado
4. **FALTA**: "Exportação de dados" não está implementada
5. **FALTA**: "Suporte prioritário" não tem diferenciação no sistema

---

## 🌟 Plano SUPER PLUS (R$ 159,90/mês)

### Prometido na Landing Page
- ✅ Agendamentos ilimitados
- ✅ Serviços ilimitados
- ✅ Pagamentos ilimitados
- ✅ Agenda online completa
- ✅ WhatsApp - Confirmações
- ✅ WhatsApp - Lembretes
- ✅ WhatsApp - Remarketing
- ✅ WhatsApp - Reagendamentos
- ✅ WhatsApp - FAQ Automático
- ✅ Relatórios avançados + exportação
- ✅ Suporte premium e onboarding
- ✅ API personalizada

### Implementado no Código
**Arquivo: `src/config/stripe.ts`**
```typescript
SUPER_PLUS: {
  price: 159.90,
  stripePriceId: 'price_1RfWk1E6J8OSZPHguOjga8um',
  features: [
    'Agendamentos ilimitados',
    'Serviços ilimitados',
    'Todas as funcionalidades Pro',
    'Onboarding personalizado',
    'Suporte premium 24/7',
    'Integrações personalizadas',
    'Relatórios customizados'
  ]
}
```

### ⚠️ Gaps Identificados
1. **FALTA**: "WhatsApp - Remarketing" não está implementado
2. **FALTA**: "WhatsApp - Reagendamentos" não está implementado
3. **FALTA**: "WhatsApp - FAQ Automático" não está implementado
4. **FALTA**: "API personalizada" não está implementada
5. **FALTA**: "Relatórios customizados" não está implementado
6. **FALTA**: "Integrações personalizadas" não está implementada

---

## 🔴 PROBLEMAS CRÍTICOS IDENTIFICADOS

### 1. Sistema de Limites NÃO Está Funcionando
**Localização**: `src/hooks/usePaymentBlock.ts`

O hook `usePaymentBlock` apenas verifica **atrasos de pagamento**, mas NÃO verifica se o usuário excedeu os limites do plano (agendamentos, serviços, pagamentos).

```typescript
// ATUAL: Apenas verifica atraso de pagamento
const overdueStatus = await PaymentOverdueService.checkOverdueStatus(user.id);

// FALTA: Verificar limites de uso
// - Bloquear criação de agendamento após 10/100/400
// - Bloquear criação de serviço após 3/10/100
// - Bloquear pagamentos após 10/100/400
```

### 2. Funcionalidades do WhatsApp NÃO Estão Condicionadas ao Plano
**Problema**: Todas as funcionalidades do WhatsApp parecem estar disponíveis para todos os planos, sem verificação.

**Deveria ter**:
- FREE: Apenas confirmações
- START: Confirmações + Lembretes
- PRO: Confirmações + Lembretes + Reagendamentos + FAQ
- SUPER PLUS: Tudo + Remarketing

### 3. Relatórios NÃO Têm Diferenciação
**Problema**: Não há diferença entre "Relatórios básicos" e "Relatórios avançados" no código.

**Deveria ter**:
- FREE: Sem relatórios
- START: Relatórios básicos (métricas simples)
- PRO/SUPER: Relatórios avançados + exportação

### 4. Funcionalidades Prometidas NÃO Implementadas
- ❌ WhatsApp - Reagendamentos
- ❌ WhatsApp - FAQ Automático
- ❌ WhatsApp - Remarketing
- ❌ Exportação de dados
- ❌ API personalizada
- ❌ Link personalizado (URL customizada)
- ❌ Relatórios customizados

---

## 📋 RECOMENDAÇÕES URGENTES

### Prioridade ALTA (Implementar Imediatamente)

1. **Implementar Sistema de Limites de Uso**
   - Criar middleware que verifica limites antes de criar agendamento
   - Criar middleware que verifica limites antes de criar serviço
   - Criar middleware que verifica limites antes de processar pagamento
   - Bloquear ações quando limite for atingido
   - Mostrar mensagem clara de upgrade

2. **Condicionar Funcionalidades do WhatsApp ao Plano**
   - Verificar plano antes de enviar lembretes
   - Bloquear reagendamentos para planos inferiores a PRO
   - Bloquear FAQ automático para planos inferiores a PRO

3. **Implementar Diferenciação de Relatórios**
   - Criar relatórios básicos (START)
   - Criar relatórios avançados (PRO/SUPER)
   - Adicionar exportação para PRO/SUPER

### Prioridade MÉDIA (Implementar em 30 dias)

4. **Implementar Funcionalidades Prometidas**
   - WhatsApp - Reagendamentos (PRO/SUPER)
   - WhatsApp - FAQ Automático (PRO/SUPER)
   - Exportação de dados (PRO/SUPER)
   - Link personalizado (START+)

5. **Atualizar Landing Page**
   - Remover funcionalidades não implementadas OU
   - Adicionar "Em breve" nas funcionalidades futuras

### Prioridade BAIXA (Roadmap Futuro)

6. **Funcionalidades Avançadas**
   - WhatsApp - Remarketing (SUPER)
   - API personalizada (SUPER)
   - Relatórios customizados (SUPER)
   - Integrações personalizadas (SUPER)

---

## 🎯 PLANO DE AÇÃO SUGERIDO

### Fase 1: Correção Crítica (1-2 semanas)
1. Implementar sistema de contagem e limites de uso
2. Adicionar verificações de plano antes de ações críticas
3. Criar alertas de limite atingido com CTA para upgrade

### Fase 2: Alinhamento Marketing/Produto (2-3 semanas)
1. Implementar diferenciação de relatórios
2. Condicionar funcionalidades do WhatsApp ao plano
3. Atualizar landing page para refletir realidade atual

### Fase 3: Novas Funcionalidades (1-2 meses)
1. Implementar reagendamentos automáticos
2. Implementar FAQ automático
3. Implementar exportação de dados
4. Implementar link personalizado

---

## 📊 TABELA COMPARATIVA FINAL

| Funcionalidade | Landing Page | Código Real | Status |
|----------------|--------------|-------------|--------|
| Limites de agendamentos | ✅ Definido | ❌ Não verificado | 🔴 CRÍTICO |
| Limites de serviços | ✅ Definido | ❌ Não verificado | 🔴 CRÍTICO |
| Limites de pagamentos | ✅ Definido | ❌ Não mencionado | 🔴 CRÍTICO |
| WhatsApp - Confirmações | ✅ Todos planos | ✅ Implementado | ✅ OK |
| WhatsApp - Lembretes | ✅ START+ | ⚠️ Não condicionado | 🟡 ATENÇÃO |
| WhatsApp - Reagendamentos | ✅ PRO+ | ❌ Não implementado | 🔴 FALTA |
| WhatsApp - FAQ | ✅ PRO+ | ❌ Não implementado | 🔴 FALTA |
| WhatsApp - Remarketing | ✅ SUPER | ❌ Não implementado | 🔴 FALTA |
| Relatórios básicos | ✅ START+ | ⚠️ Sem diferenciação | 🟡 ATENÇÃO |
| Relatórios avançados | ✅ PRO+ | ⚠️ Sem diferenciação | 🟡 ATENÇÃO |
| Exportação de dados | ✅ PRO+ | ❌ Não implementado | 🔴 FALTA |
| Link personalizado | ✅ START+ | ❌ Não implementado | 🔴 FALTA |
| API personalizada | ✅ SUPER | ❌ Não implementado | 🔴 FALTA |

---

## 💡 CONCLUSÃO

**Status Geral**: 🔴 **CRÍTICO - Requer Ação Imediata**

O sistema está prometendo funcionalidades na landing page que não estão implementadas ou não estão condicionadas aos planos corretos. Isso pode gerar:

1. **Problemas Legais**: Propaganda enganosa
2. **Insatisfação de Clientes**: Pagam por recursos que não funcionam
3. **Perda de Receita**: Usuários FREE usando recursos de planos pagos
4. **Reputação**: Avaliações negativas por promessas não cumpridas

**Ação Recomendada**: Implementar sistema de limites e verificações de plano URGENTEMENTE antes de continuar vendendo assinaturas.

---

**Gerado em**: 21/02/2026  
**Autor**: Análise Técnica Kiro AI  
**Versão**: 1.0
