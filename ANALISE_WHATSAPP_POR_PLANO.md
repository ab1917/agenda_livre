# Análise: Mensagens WhatsApp Diferenciadas por Plano

**Data**: 21/02/2026  
**Status**: ✅ IMPLEMENTADO - Em Validação

---

## 📋 Resumo Executivo

Análise completa dos workflows n8n de WhatsApp e como diferenciar mensagens por plano do usuário.

---

## 🔍 Situação Atual

### Workflows n8n Existentes

1. **Confirmação de Agendamento** (`n8n/Confimação Agendamento WhatsApp.json`)
   - Webhook: `/whatsapp/confirmation`
   - Envia mensagem de confirmação com botões interativos
   - Inclui: Data, hora, profissional, serviço, endereço
   - Botões: ✅ Confirmar | ❌ Cancelar

2. **Lembrete de Agendamento** (`n8n/Lembrete de Agendamento.json`)
   - Execução automática a cada 30 minutos
   - Verifica agendamentos confirmados
   - Envia lembretes em horários configuráveis (24h, 8h, 2h, 30min antes)
   - Inclui: Data, hora, profissional, serviço, endereço
   - Botões: ✅ Confirmar | ❌ Cancelar | 📅 Reagendar

### Página de Gerenciamento Existente

**Arquivo**: `src/pages/AppointmentManagePage.tsx`

✅ **Já implementada** com funcionalidades completas:
- Confirmação de presença
- Reagendamento (com calendário e horários disponíveis)
- Cancelamento
- Acesso via código de confirmação
- URL: `/appointment/manage?code={confirmation_code}&action={action}`

---

## 🎯 Diferenciação por Plano

### Opção 1: Mensagens Únicas (Recomendado) ✅

**Vantagem**: Simplicidade - um único workflow para todos os planos

**Como funciona**:
- Todos os planos recebem a mesma mensagem
- A diferenciação está nos **limites de envio** (já implementado no SQL)
- FREE: Apenas confirmações (limite de mensagens)
- START+: Confirmações + Lembretes
- PRO+: Confirmações + Lembretes + Reagendamentos
- SUPER_PLUS: Tudo + Remarketing

**Implementação**:
```typescript
// No workflow n8n, verificar plano antes de enviar
const { data: professional } = await supabase
  .from('professionals')
  .select('plan')
  .eq('id', professional_id)
  .single();

// Verificar se plano permite lembretes
const allowedPlans = ['start', 'pro', 'super_plus'];
if (reminderType === 'reminder' && !allowedPlans.includes(professional.plan)) {
  console.log('⚠️ Plano FREE não permite lembretes');
  return; // Não enviar
}
```

---

### Opção 2: Mensagens Diferentes por Plano

**Vantagem**: Personalização - mensagens específicas para cada plano

**Como funciona**:
- Criar templates de mensagem diferentes por plano
- FREE: Mensagem básica sem botões
- START: Mensagem com botões de confirmação
- PRO: Mensagem com botões + link para reagendamento
- SUPER_PLUS: Mensagem premium com todas as opções

**Implementação**:
```typescript
// No workflow n8n, buscar template baseado no plano
const templates = {
  free: `Olá {client_name}! Seu agendamento está confirmado para {date} às {time}.`,
  
  start: `Olá {client_name}! 👋
Seu agendamento está confirmado:
📅 {date}
⏰ {time}
👨‍⚕️ {professional}

✅ Digite 1 para confirmar
❌ Digite 2 para cancelar`,
  
  pro: `Olá {client_name}! 👋
Seu agendamento está confirmado:
📅 {date}
⏰ {time}
👨‍⚕️ {professional}
🔧 {service}
📍 {address}

Gerencie seu agendamento:
✅ Digite 1 - Confirmar
❌ Digite 2 - Cancelar
📅 Digite 3 - Reagendar

🔗 Link: {manage_url}`,
  
  super_plus: `🌟 Olá {client_name}! 👋
Seu agendamento VIP está confirmado:
📅 {date}
⏰ {time}
👨‍⚕️ {professional}
🔧 {service}
📍 {address}

✨ Benefícios SUPER PLUS:
• Prioridade no atendimento
• Suporte 24/7
• Reagendamento ilimitado

Gerencie seu agendamento:
✅ Digite 1 - Confirmar
❌ Digite 2 - Cancelar
📅 Digite 3 - Reagendar

🔗 Link: {manage_url}`
};

const message = templates[professional.plan] || templates.free;
```

---

## 📊 Comparação de Opções

| Aspecto | Opção 1 (Única) | Opção 2 (Diferenciada) |
|---------|-----------------|------------------------|
| **Complexidade** | ✅ Baixa | ⚠️ Média |
| **Manutenção** | ✅ Fácil | ⚠️ Trabalhosa |
| **Personalização** | ⚠️ Limitada | ✅ Alta |
| **Consistência** | ✅ Alta | ⚠️ Requer atenção |
| **Tempo de Implementação** | ✅ Rápido (1-2h) | ⚠️ Médio (4-6h) |
| **Diferenciação de Valor** | ⚠️ Baixa | ✅ Alta |

---

## 🚀 Recomendação

### Implementar Opção 1 (Mensagens Únicas) + Controle de Funcionalidades

**Por quê?**
1. ✅ Simplicidade - menos código para manter
2. ✅ Consistência - todos recebem informações completas
3. ✅ Já temos controle de limites no SQL
4. ✅ Página de gerenciamento já existe e funciona
5. ✅ Diferenciação está nos **recursos disponíveis**, não na mensagem

**Como diferenciar por plano:**

| Plano | Confirmação | Lembretes | Reagendamento | Remarketing |
|-------|-------------|-----------|---------------|-------------|
| **FREE** | ✅ Sim | ❌ Não | ❌ Não | ❌ Não |
| **START** | ✅ Sim | ✅ Sim | ⚠️ Via página | ❌ Não |
| **PRO** | ✅ Sim | ✅ Sim | ✅ Sim | ❌ Não |
| **SUPER_PLUS** | ✅ Sim | ✅ Sim | ✅ Sim | ✅ Sim |

---

## 🔧 Implementação Recomendada

### Passo 1: Adicionar Verificação de Plano no Workflow de Lembretes

**Arquivo**: `n8n/Lembrete de Agendamento.json`

Adicionar nó de verificação de plano antes de enviar:

```javascript
// Novo nó: "Verificar Plano para Lembretes"
const appointment = $('Validar se Lembrete Pode ser Enviado').item.json;
const professional = $('Buscar Profissional').item.json;

// Planos que permitem lembretes
const allowedPlans = ['start', 'pro', 'super_plus'];
const userPlan = (professional.plan || 'free').toLowerCase();

if (!allowedPlans.includes(userPlan)) {
  console.log(`⚠️ Plano ${userPlan} não permite lembretes automáticos`);
  throw new Error('PLAN_RESTRICTION: Lembretes disponíveis apenas para planos START ou superior');
}

console.log(`✅ Plano ${userPlan} permite lembretes`);
return [{ json: appointment }];
```

### Passo 2: Adicionar Badge de Plano nas Mensagens (Opcional)

Para diferenciar visualmente sem mudar a estrutura:

```javascript
// Adicionar badge no início da mensagem baseado no plano
const planBadges = {
  free: '',
  start: '🟢 ',
  pro: '🔵 PRO | ',
  super_plus: '🌟 SUPER PLUS | '
};

const badge = planBadges[professional.plan] || '';
const message = `${badge}${baseMessage}`;
```

### Passo 3: Condicionar Botões de Reagendamento

```javascript
// Apenas PRO+ tem botão de reagendamento direto
const allowReschedule = ['pro', 'super_plus'].includes(professional.plan);

const buttons = [
  { type: "reply", displayText: "✅ Confirmar", id: `confirmar_${code}` },
  { type: "reply", displayText: "❌ Cancelar", id: `cancelar_${code}` }
];

if (allowReschedule) {
  buttons.push({ 
    type: "reply", 
    displayText: "📅 Reagendar", 
    id: `reagendar_${code}` 
  });
}
```

---

## 📝 Funcionalidades por Plano

### FREE
- ✅ Confirmação de agendamento (mensagem única)
- ❌ Sem lembretes automáticos
- ❌ Sem reagendamento via WhatsApp
- ⚠️ Pode acessar página de gerenciamento via link

### START
- ✅ Confirmação de agendamento
- ✅ Lembretes automáticos (24h, 8h, 2h, 30min antes)
- ⚠️ Reagendamento apenas via página web
- ✅ Acesso à página de gerenciamento

### PRO
- ✅ Confirmação de agendamento
- ✅ Lembretes automáticos
- ✅ Reagendamento via WhatsApp (botão direto)
- ✅ Acesso à página de gerenciamento
- ✅ Botões interativos completos

### SUPER_PLUS
- ✅ Tudo do PRO
- ✅ Remarketing (mensagens para clientes inativos)
- ✅ Mensagens personalizadas
- ✅ Prioridade no envio

---

## 🎯 Próximos Passos

### ✅ Fase 1: Implementar Controle de Lembretes (CONCLUÍDO)
1. ✅ Adicionar verificação de plano no workflow de lembretes
2. ✅ Bloquear lembretes para plano FREE
3. ⏳ Testar com usuários de diferentes planos (EM ANDAMENTO)
4. ⏳ Documentar comportamento (EM ANDAMENTO)

### Fase 2: Diferenciar Botões (1-2 horas)
1. ✅ Adicionar lógica condicional para botões
2. ✅ PRO+ tem botão de reagendamento
3. ✅ FREE/START apenas confirmação/cancelamento
4. ✅ Testar interações

### Fase 3: Implementar Remarketing (4-6 horas) - SUPER_PLUS
1. ❌ Criar workflow de remarketing
2. ❌ Identificar clientes inativos (sem agendamento há X dias)
3. ❌ Enviar mensagens personalizadas
4. ❌ Condicionar ao plano SUPER_PLUS

---

## 💡 Observações Importantes

### 1. Página de Gerenciamento Já Existe ✅
- URL: `/appointment/manage?code={confirmation_code}`
- Funcionalidades: Confirmar, Reagendar, Cancelar
- Responsiva e funcional
- **Não precisa criar nada novo!**

### 2. Links nas Mensagens
Todos os planos podem incluir link para a página de gerenciamento:
```
🔗 Gerencie seu agendamento:
https://voceagenda.app/appointment/manage?code={confirmation_code}
```

### 3. Controle de Limites Já Implementado ✅
- Função SQL: `can_send_whatsapp_message(user_id)`
- Incremento automático: `increment_whatsapp_used(user_id)`
- Já está funcionando no sistema

### 4. Workflows n8n Estão Ativos
- Confirmação: Webhook `/whatsapp/confirmation`
- Lembretes: Execução automática a cada 30min
- **Apenas precisa adicionar verificação de plano**

---

## 🔍 Análise de Impacto

### Mudanças Necessárias

#### Mínimas (Opção 1 - Recomendada)
- ✅ Adicionar 1 nó no workflow de lembretes (verificação de plano)
- ✅ Adicionar lógica condicional para botões
- ✅ Testar com diferentes planos
- ⏱️ Tempo estimado: 2-3 horas

#### Médias (Opção 2 - Mensagens Diferentes)
- ⚠️ Criar templates por plano
- ⚠️ Adicionar lógica de seleção de template
- ⚠️ Manter 4 versões de cada mensagem
- ⚠️ Testar todas as combinações
- ⏱️ Tempo estimado: 6-8 horas

---

## ✅ Conclusão

**Recomendação Final**: Implementar Opção 1 (Mensagens Únicas) com controle de funcionalidades por plano.

**Justificativa**:
1. ✅ Menor complexidade
2. ✅ Mais fácil de manter
3. ✅ Página de gerenciamento já existe
4. ✅ Controle de limites já implementado
5. ✅ Diferenciação clara entre planos (recursos, não mensagens)

**Próximo Passo Imediato**:
Adicionar verificação de plano no workflow de lembretes para bloquear envio para plano FREE.

---

**Data da Análise**: 21/02/2026  
**Analista**: Sistema Kiro AI  
**Status**: ✅ PRONTO PARA IMPLEMENTAÇÃO

