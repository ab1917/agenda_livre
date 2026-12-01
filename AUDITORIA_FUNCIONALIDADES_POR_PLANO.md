# Auditoria de Funcionalidades Condicionadas ao Plano

**Data**: 21/02/2026  
**Status**: 🔴 CRÍTICO - Funcionalidades não estão condicionadas aos planos

---

## 📋 Resumo Executivo

Auditoria completa para verificar se as funcionalidades prometidas na landing page estão sendo condicionadas ao plano do usuário. Resultado: **A maioria das funcionalidades NÃO está condicionada ao plano**.

---

## 🔍 Funcionalidades Auditadas

### 1. ❌ RELATÓRIOS - NÃO Condicionado

#### O Que Foi Prometido:
- **FREE**: Sem relatórios
- **START**: Relatórios básicos
- **PRO**: Relatórios avançados + exportação
- **SUPER_PLUS**: Relatórios customizados

#### O Que Está Implementado:
**Arquivo**: `src/pages/StatsPage.tsx`

```typescript
// ❌ NENHUMA verificação de plano!
export const StatsPage: React.FC = () => {
  const { user } = useAuth();
  // Mostra estatísticas para TODOS os usuários
  // Não há diferenciação por plano
}
```

**Métricas Mostradas** (para TODOS os planos):
- Total de Agendamentos
- Total de Clientes
- Receita Total
- Taxa de Conclusão
- Status dos Agendamentos
- Resumo Geral

#### 🔴 Problema:
- Usuários FREE têm acesso a relatórios completos
- Não há diferença entre relatórios "básicos" e "avançados"
- Não há funcionalidade de exportação (prometida para PRO+)
- Não há relatórios customizados (prometidos para SUPER_PLUS)

#### ✅ Solução Necessária:
```typescript
import { usePlanLimits } from '@/middleware/serviceBlockingMiddleware';

export const StatsPage: React.FC = () => {
  const { user } = useAuth();
  const { limitsStatus } = usePlanLimits(user?.id);
  
  // Verificar plano do usuário
  const userPlan = limitsStatus?.plan || 'free';
  
  // Condicionar funcionalidades
  const canViewBasicReports = ['start', 'pro', 'super_plus'].includes(userPlan);
  const canViewAdvancedReports = ['pro', 'super_plus'].includes(userPlan);
  const canExportData = ['pro', 'super_plus'].includes(userPlan);
  
  if (!canViewBasicReports) {
    return <UpgradePrompt feature="Relatórios" />;
  }
  
  // Mostrar apenas métricas permitidas pelo plano
}
```

---

### 2. ❌ WHATSAPP - LEMBRETES - NÃO Condicionado

#### O Que Foi Prometido:
- **FREE**: Apenas confirmações
- **START+**: Confirmações + Lembretes
- **PRO+**: Confirmações + Lembretes + Reagendamentos + FAQ
- **SUPER_PLUS**: Tudo + Remarketing

#### O Que Está Implementado:
**Arquivo**: `src/hooks/useWhatsAppIntegration.ts`

```typescript
// ✅ Verificação de limite implementada (após nossa correção)
const { data: canSend } = await supabase.rpc('can_send_whatsapp_message', {
  p_user_id: professionalData.user_id
});

// ❌ MAS: Não verifica TIPO de mensagem vs plano
// Usuário FREE pode enviar lembretes (deveria ser só START+)
```

#### 🔴 Problema:
- Função `sendReminder` não verifica plano
- Usuários FREE podem enviar lembretes (deveria ser bloqueado)
- Não há implementação de Reagendamentos
- Não há implementação de FAQ Automático
- Não há implementação de Remarketing

#### ✅ Solução Necessária:
```typescript
const sendReminder = async (appointmentData: Appointment): Promise<WhatsAppResponse> => {
  // Buscar plano do usuário
  const { data: professionalData } = await supabase
    .from('professionals')
    .select('user_id, plan')
    .eq('id', appointmentData.professional_id)
    .single();
  
  // Verificar se plano permite lembretes
  const allowedPlans = ['start', 'pro', 'super_plus'];
  if (!allowedPlans.includes(professionalData.plan)) {
    return {
      success: false,
      message: 'Lembretes WhatsApp disponíveis apenas para planos START ou superior',
      error: 'PLAN_RESTRICTION'
    };
  }
  
  // Continuar com envio...
}
```

---

### 3. ❌ WHATSAPP - REAGENDAMENTOS - NÃO Implementado

#### O Que Foi Prometido:
- **PRO+**: Reagendamentos automáticos via WhatsApp

#### O Que Está Implementado:
**Status**: ❌ Funcionalidade NÃO existe

#### ✅ Solução Necessária:
1. Criar função `sendRescheduleRequest` no hook WhatsApp
2. Criar workflow n8n para reagendamentos
3. Condicionar ao plano PRO ou superior

---

### 4. ❌ WHATSAPP - FAQ AUTOMÁTICO - NÃO Implementado

#### O Que Foi Prometido:
- **PRO+**: FAQ Automático via WhatsApp

#### O Que Está Implementado:
**Status**: ❌ Funcionalidade NÃO existe

#### ✅ Solução Necessária:
1. Criar sistema de FAQ com respostas automáticas
2. Integrar com Evolution API
3. Condicionar ao plano PRO ou superior

---

### 5. ❌ WHATSAPP - REMARKETING - NÃO Implementado

#### O Que Foi Prometido:
- **SUPER_PLUS**: Remarketing via WhatsApp

#### O Que Está Implementado:
**Status**: ❌ Funcionalidade NÃO existe

#### ✅ Solução Necessária:
1. Criar sistema de remarketing (clientes inativos)
2. Criar campanhas automáticas
3. Condicionar ao plano SUPER_PLUS

---

### 6. ❌ EXPORTAÇÃO DE DADOS - NÃO Implementado

#### O Que Foi Prometido:
- **PRO+**: Exportação de dados (CSV, Excel)

#### O Que Está Implementado:
**Status**: ❌ Funcionalidade NÃO existe

**Arquivo**: `src/pages/StatsPage.tsx` - Sem botão de exportação

#### ✅ Solução Necessária:
```typescript
// Adicionar botão de exportação
{canExportData && (
  <Button onClick={handleExportData}>
    <Download className="mr-2" />
    Exportar Dados
  </Button>
)}

const handleExportData = async () => {
  // Gerar CSV ou Excel com dados
  const csv = generateCSV(stats);
  downloadFile(csv, 'relatorio.csv');
};
```

---

### 7. ❌ LINK PERSONALIZADO - NÃO Implementado

#### O Que Foi Prometido:
- **START+**: Link de agendamento personalizado

#### O Que Está Implementado:
**Status**: ⚠️ Parcialmente - Todos têm slug, mas não é "personalizado"

**Arquivo**: `src/components/PublicBooking.tsx`
```typescript
// URL atual: /book/{slug}
// slug é gerado automaticamente, não personalizado pelo usuário
```

#### ✅ Solução Necessária:
1. Permitir usuários START+ escolherem slug customizado
2. Validar unicidade do slug
3. Bloquear edição de slug para plano FREE

---

### 8. ❌ API PERSONALIZADA - NÃO Implementado

#### O Que Foi Prometido:
- **SUPER_PLUS**: API personalizada

#### O Que Está Implementado:
**Status**: ❌ Funcionalidade NÃO existe

#### ✅ Solução Necessária:
1. Criar endpoints de API REST
2. Gerar API keys para usuários SUPER_PLUS
3. Documentar API (Swagger/OpenAPI)

---

### 9. ❌ SUPORTE DIFERENCIADO - NÃO Implementado

#### O Que Foi Prometido:
- **FREE**: Suporte por email
- **START**: Suporte por email e chat
- **PRO**: Suporte prioritário
- **SUPER_PLUS**: Suporte premium 24/7

#### O Que Está Implementado:
**Status**: ❌ Sem diferenciação de suporte

#### ✅ Solução Necessária:
1. Criar sistema de tickets com priorização por plano
2. Adicionar badge de plano nos tickets
3. SLA diferenciado por plano

---

## 📊 Tabela Resumo de Auditoria

| Funcionalidade | Prometido | Implementado | Condicionado ao Plano | Status |
|----------------|-----------|--------------|----------------------|--------|
| **Relatórios Básicos** | START+ | ✅ Sim | ❌ Não | 🔴 CRÍTICO |
| **Relatórios Avançados** | PRO+ | ⚠️ Parcial | ❌ Não | 🔴 CRÍTICO |
| **Exportação de Dados** | PRO+ | ❌ Não | ❌ Não | 🔴 FALTA |
| **WhatsApp - Confirmações** | Todos | ✅ Sim | ✅ Sim (limite) | ✅ OK |
| **WhatsApp - Lembretes** | START+ | ✅ Sim | ❌ Não | 🔴 CRÍTICO |
| **WhatsApp - Reagendamentos** | PRO+ | ❌ Não | ❌ Não | 🔴 FALTA |
| **WhatsApp - FAQ** | PRO+ | ❌ Não | ❌ Não | 🔴 FALTA |
| **WhatsApp - Remarketing** | SUPER | ❌ Não | ❌ Não | 🔴 FALTA |
| **Link Personalizado** | START+ | ⚠️ Parcial | ❌ Não | 🟡 ATENÇÃO |
| **API Personalizada** | SUPER | ❌ Não | ❌ Não | 🔴 FALTA |
| **Suporte Diferenciado** | Todos | ❌ Não | ❌ Não | 🟡 ATENÇÃO |

---

## 🚨 Problemas Críticos Identificados

### 1. Usuários FREE Têm Acesso a Relatórios Completos
**Risco**: Perda de receita - usuários não veem valor em upgrade

### 2. Usuários FREE Podem Enviar Lembretes WhatsApp
**Risco**: Propaganda enganosa - promete que FREE não tem lembretes

### 3. Funcionalidades Prometidas Não Existem
**Risco**: Insatisfação de clientes pagantes - pagam por recursos inexistentes

---

## 🎯 Plano de Ação Prioritário

### FASE 1: Correções Críticas (1 semana)

#### 1.1 Condicionar Relatórios ao Plano
```typescript
// Criar componente ProtectedFeature
<ProtectedFeature 
  feature="reports" 
  requiredPlan="start"
  fallback={<UpgradePrompt />}
>
  <StatsPage />
</ProtectedFeature>
```

#### 1.2 Condicionar Lembretes WhatsApp ao Plano
```typescript
// Adicionar verificação em sendReminder
if (plan === 'free') {
  return { 
    success: false, 
    error: 'PLAN_RESTRICTION',
    message: 'Lembretes disponíveis apenas para planos START ou superior'
  };
}
```

#### 1.3 Criar Diferenciação de Relatórios
- **FREE**: Sem acesso
- **START**: Métricas básicas (total agendamentos, clientes, receita)
- **PRO+**: Métricas avançadas + gráficos + tendências

### FASE 2: Implementar Funcionalidades Faltantes (2-4 semanas)

#### 2.1 Exportação de Dados (PRO+)
- Botão "Exportar" em relatórios
- Formatos: CSV, Excel
- Condicionar ao plano PRO ou superior

#### 2.2 Link Personalizado (START+)
- Permitir edição de slug
- Validar unicidade
- Bloquear para FREE

#### 2.3 WhatsApp - Reagendamentos (PRO+)
- Criar workflow n8n
- Integrar com Evolution API
- Condicionar ao plano PRO

### FASE 3: Funcionalidades Avançadas (1-2 meses)

#### 3.1 WhatsApp - FAQ Automático (PRO+)
#### 3.2 WhatsApp - Remarketing (SUPER_PLUS)
#### 3.3 API Personalizada (SUPER_PLUS)

---

## 📝 Código de Exemplo - Componente ProtectedFeature

```typescript
// src/components/ProtectedFeature.tsx
import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useProfessional } from '@/hooks/useProfessional';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface ProtectedFeatureProps {
  feature: string;
  requiredPlan: 'start' | 'pro' | 'super_plus';
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

const PLAN_HIERARCHY = {
  free: 0,
  start: 1,
  pro: 2,
  super_plus: 3
};

export const ProtectedFeature: React.FC<ProtectedFeatureProps> = ({
  feature,
  requiredPlan,
  children,
  fallback
}) => {
  const { user } = useAuth();
  const { professional } = useProfessional();
  const navigate = useNavigate();
  
  const userPlan = professional?.plan || 'free';
  const hasAccess = PLAN_HIERARCHY[userPlan] >= PLAN_HIERARCHY[requiredPlan];
  
  if (hasAccess) {
    return <>{children}</>;
  }
  
  if (fallback) {
    return <>{fallback}</>;
  }
  
  // Fallback padrão
  return (
    <Card className="max-w-2xl mx-auto mt-8">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lock className="h-5 w-5" />
          Recurso Bloqueado
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p>
          O recurso <strong>{feature}</strong> está disponível apenas para planos{' '}
          <strong>{requiredPlan.toUpperCase()}</strong> ou superior.
        </p>
        <p className="text-sm text-muted-foreground">
          Seu plano atual: <strong>{userPlan.toUpperCase()}</strong>
        </p>
        <Button onClick={() => navigate('/subscription')}>
          Fazer Upgrade do Plano
        </Button>
      </CardContent>
    </Card>
  );
};
```

---

## ✅ Checklist de Implementação

### Imediato (Esta Semana)
- [ ] Criar componente `ProtectedFeature`
- [ ] Condicionar `StatsPage` ao plano START+
- [ ] Adicionar verificação de plano em `sendReminder`
- [ ] Criar diferenciação básica vs avançada em relatórios

### Curto Prazo (2 Semanas)
- [ ] Implementar exportação de dados (PRO+)
- [ ] Permitir personalização de slug (START+)
- [ ] Criar relatórios avançados (PRO+)
- [ ] Adicionar gráficos e tendências (PRO+)

### Médio Prazo (1 Mês)
- [ ] Implementar reagendamentos WhatsApp (PRO+)
- [ ] Implementar FAQ automático (PRO+)
- [ ] Criar sistema de suporte com priorização

### Longo Prazo (2+ Meses)
- [ ] Implementar remarketing WhatsApp (SUPER_PLUS)
- [ ] Criar API personalizada (SUPER_PLUS)
- [ ] Implementar relatórios customizados (SUPER_PLUS)

---

## 💡 Conclusão

**Status Geral**: 🔴 **CRÍTICO**

A maioria das funcionalidades prometidas na landing page:
1. ❌ Não está implementada OU
2. ❌ Não está condicionada ao plano correto

**Risco Legal**: Propaganda enganosa  
**Risco Financeiro**: Perda de receita (usuários FREE usando recursos pagos)  
**Risco Reputacional**: Clientes pagantes insatisfeitos

**Ação Recomendada**: Implementar condicionamento de funcionalidades URGENTEMENTE.

---

**Data da Auditoria**: 21/02/2026  
**Auditor**: Sistema Kiro AI  
**Próxima Revisão**: Após implementação das correções
