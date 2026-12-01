# Análise de Impacto — Múltiplos Profissionais por Conta (v2 — Modelo Definitivo)

**Planos:** Pro (até 10 profissionais) | Super Plus (até 100 profissionais)  
**Data:** Fevereiro 2026  
**Modelo:** Serviços centralizados na conta + vínculo N:N com profissionais + link único de booking

---

## 1. Visão Geral do Modelo Definitivo

### Conceito central
Os **serviços pertencem à conta** (admin). Cada serviço tem uma lista de quais profissionais o realizam. O cliente acessa um **link único da conta** e escolhe: profissional → serviços que ele faz → data/hora disponível dele.

### Fluxo do cliente no booking público
```
/agenda/slug-da-conta
  ↓
[1] Escolhe o profissional  (Ana, Maria, João...)
  ↓
[2] Escolhe o serviço       (apenas os que aquele profissional realiza)
  ↓
[3] Escolhe a data          (baseado na disponibilidade do profissional selecionado)
  ↓
[4] Escolhe o horário       (slots livres do profissional, descontando agendamentos existentes e bloqueios)
  ↓
[5] Preenche dados e confirma
```

Para contas Free/Start (1 profissional), o passo 1 é pulado automaticamente.

### O que cada profissional tem de próprio
- ✅ Agenda (agendamentos vinculados ao seu `professional_id`)
- ✅ Horários de disponibilidade (`availability_slots` por `professional_id`)
- ✅ Bloqueios de horário (`blocked_times` por `professional_id`)
- ✅ Foto e nome exibidos no booking público

### O que é centralizado no admin
- 🔒 Serviços (catálogo único da conta, com vínculo para profissionais)
- 🔒 Pagamentos / PagBank
- 🔒 WhatsApp / Evolution API
- 🔒 Lembretes automáticos
- 🔒 Clientes (base compartilhada)
- 🔒 Cupons
- 🔒 Configurações da conta
- 🔒 Assinatura / plano
- 🔒 Fluxo de caixa (visão consolidada)
- 🔒 Dashboard (visão consolidada)

---

## 2. Mudanças no Banco de Dados

### 2.1 Tabela `professionals` — adicionar campos de equipe

```sql
ALTER TABLE professionals
  ADD COLUMN role TEXT NOT NULL DEFAULT 'admin'
    CHECK (role IN ('admin', 'staff')),
  ADD COLUMN owner_user_id UUID REFERENCES auth.users(id),
  ADD COLUMN display_name TEXT,
  ADD COLUMN is_active BOOLEAN DEFAULT true;

-- Profissionais existentes são admin
UPDATE professionals SET owner_user_id = user_id WHERE role = 'admin';
```

- `role = 'admin'`: dono da conta (quem assinou)
- `role = 'staff'`: profissional adicional cadastrado pelo admin
- `owner_user_id`: para staff, aponta para o `user_id` do admin
- `display_name`: nome exibido no booking (pode ser diferente do nome da conta)

### 2.2 Tabela `services` — migrar para pertencer à conta

```sql
-- Adicionar owner_user_id (conta dona do serviço)
ALTER TABLE services ADD COLUMN owner_user_id UUID REFERENCES auth.users(id);

-- Migrar dados existentes
UPDATE services s
SET owner_user_id = p.user_id
FROM professionals p
WHERE s.professional_id = p.id;

-- professional_id em services passa a ser opcional (NULL = serviço da conta sem vínculo ainda)
ALTER TABLE services ALTER COLUMN professional_id DROP NOT NULL;
```

### 2.3 Nova tabela `service_professionals` — vínculo N:N

```sql
CREATE TABLE service_professionals (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id      UUID NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  professional_id UUID NOT NULL REFERENCES professionals(id) ON DELETE CASCADE,
  created_at      TIMESTAMPTZ DEFAULT now(),
  UNIQUE (service_id, professional_id)
);

CREATE INDEX idx_sp_service ON service_professionals(service_id);
CREATE INDEX idx_sp_professional ON service_professionals(professional_id);
```

### 2.4 Tabelas que NÃO mudam estruturalmente

Já têm `professional_id` e funcionam perfeitamente para múltiplos profissionais:

| Tabela | Situação |
|---|---|
| `availability_slots` | ✅ Pronto — horários por profissional |
| `blocked_times` | ✅ Pronto — bloqueios por profissional |
| `appointments` | ✅ Pronto — agendamentos por profissional |
| `clients` | ✅ Pronto — clientes por conta (professional_id do admin) |

### 2.5 Atualizar RLS Policies

```sql
-- Admin vê todos os profissionais da sua conta
CREATE POLICY "owner_sees_staff" ON professionals FOR SELECT
  USING (user_id = auth.uid() OR owner_user_id = auth.uid());

-- Admin gerencia serviços da sua conta
CREATE POLICY "owner_manages_services" ON services FOR ALL
  USING (owner_user_id = auth.uid());

-- Vínculo serviço-profissional: admin gerencia
CREATE POLICY "owner_manages_service_professionals" ON service_professionals FOR ALL
  USING (
    service_id IN (SELECT id FROM services WHERE owner_user_id = auth.uid())
  );

-- availability_slots: admin gerencia horários de qualquer profissional da conta
CREATE POLICY "owner_manages_availability" ON availability_slots FOR ALL
  USING (
    professional_id IN (
      SELECT id FROM professionals
      WHERE user_id = auth.uid() OR owner_user_id = auth.uid()
    )
  );
```

---

## 3. Ponto Crítico: Horários no Booking Público

Este é o ponto mais sensível da implementação. Quando o cliente seleciona um profissional, o sistema precisa calcular os slots disponíveis considerando:

1. `availability_slots` do profissional selecionado (dias/horários que ele trabalha)
2. `blocked_times` do profissional selecionado (feriados, folgas, etc.)
3. `appointments` existentes do profissional selecionado (horários já ocupados)
4. Duração do serviço selecionado (para calcular quantos slots ocupa)

**A boa notícia:** a lógica de cálculo de slots já existe no `PublicBooking.tsx` e já usa `professional_id` corretamente. A única mudança é que o `professional_id` usado na consulta passa a ser o do profissional **selecionado pelo cliente**, não o da conta.

**Fluxo atual do PublicBooking:**
```
slug → professional_id fixo → carrega slots/bloqueios/agendamentos desse professional_id
```

**Fluxo novo:**
```
slug-da-conta → lista profissionais → cliente seleciona → professional_id dinâmico
             → carrega slots/bloqueios/agendamentos do professional_id selecionado
```

A query de disponibilidade não muda — só o `professional_id` que alimenta ela passa a ser dinâmico.

---

## 4. Impacto no Frontend — Módulo por Módulo

### 4.1 `PublicBooking.tsx` ← IMPACTO ALTO (mas cirúrgico)

**Hoje:** Busca profissional por `slug` → carrega serviços do `professional_id`

**Mudança:**
- Buscar conta pelo `slug` (que passa a ser da conta, não do profissional)
- Se conta tem múltiplos profissionais: mostrar step de seleção de profissional
- Se conta tem 1 profissional (Free/Start): pular step, comportamento atual
- Após seleção do profissional: filtrar serviços via `service_professionals`
- Disponibilidade: usar `professional_id` do selecionado (lógica existente, sem mudança)

```typescript
// Novo fluxo
const [step, setStep] = useState<'professional' | 'service' | 'datetime' | 'confirm'>('professional');
const [selectedProfessional, setSelectedProfessional] = useState<Professional | null>(null);

// Ao selecionar profissional → buscar serviços vinculados
const services = await supabase
  .from('service_professionals')
  .select('services(*)')
  .eq('professional_id', selectedProfessional.id);

// Disponibilidade: já usa professional_id, só muda qual ID
const slots = await getAvailableSlots(selectedProfessional.id, selectedDate, service.duration);
```

### 4.2 `ServiceManagement.tsx` ← IMPACTO MÉDIO

**Hoje:** Cria serviço com `professional_id` fixo

**Mudança:**
- Serviço criado com `owner_user_id` (da conta)
- Adicionar seção "Quem realiza este serviço?" com checkboxes dos profissionais da conta
- Salvar vínculos em `service_professionals`
- Para contas Free/Start (1 profissional): vínculo criado automaticamente, sem UI extra

### 4.3 `useProfessional` hook ← IMPACTO ALTO

**Hoje:** Retorna 1 profissional por `user_id`

**Mudança:**
- Retornar lista de todos os profissionais da conta (admin + staff)
- Manter `professional` como o admin (para módulos que não mudam)
- Adicionar `teamMembers` com a lista completa

### 4.4 `ScheduleModule` / `UnifiedCalendar` ← IMPACTO MÉDIO

**Mudança:**
- Seletor de profissional no topo ("Todos" ou individual)
- Quando "Todos": agendamentos de todos os profissionais, com cor/badge por profissional
- Quando individual: comportamento atual

### 4.5 `AvailabilityManager` ← IMPACTO MÉDIO

**Mudança:**
- Seletor de profissional no topo
- Carrega `availability_slots` do profissional selecionado
- `BlockedTimesManager` idem

### 4.6 `NewAppointmentPage` ← IMPACTO BAIXO

**Mudança:**
- Dropdown para selecionar profissional (pré-selecionado: admin)
- Serviços filtrados por `service_professionals` do profissional selecionado
- Horários do profissional selecionado

### 4.7 `AppRoutes` / Sidebar ← IMPACTO BAIXO

**Mudança:**
- Novo item "Equipe" na seção GESTÃO (Pro/Super Plus)
- Rota `/app/team`

---

## 5. Novo Módulo: Gerenciar Equipe

Página nova, acessível apenas para Pro/Super Plus.

**Funcionalidades:**
- Listar profissionais da conta (foto, nome, especialidade, status ativo/inativo)
- Cadastrar novo profissional (nome, foto, especialidade)
- Editar / desativar profissional
- Contador: "2 de 10 profissionais utilizados" (Pro)

**Rota:** `/app/team`

---

## 6. Compatibilidade com Contas Existentes (Free/Start)

Nenhuma quebra. Para contas com 1 profissional:
- `service_professionals` é populado automaticamente na migração (todos os serviços vinculados ao único profissional)
- `PublicBooking` detecta que há apenas 1 profissional e pula o step de seleção
- Comportamento idêntico ao atual

---

## 7. Limites por Plano

| Plano | Profissionais | Observação |
|---|---|---|
| Free | 1 | Apenas admin, sem staff |
| Start | 1 | Apenas admin, sem staff |
| Pro | até 10 | Admin + até 9 staff |
| Super Plus | até 100 | Admin + até 99 staff |

Limites de agendamentos/serviços são **compartilhados** entre todos os profissionais da conta.

---

## 8. Resumo das Mudanças por Complexidade

### Banco (baixa complexidade, alta prioridade)
| Mudança | Risco |
|---|---|
| `role` + `owner_user_id` em `professionals` | Baixo |
| Nova tabela `service_professionals` | Baixo |
| `owner_user_id` em `services` | Baixo |
| Migração de dados existentes | Baixo |
| Atualizar RLS policies | Médio |

### Backend/Hooks (média complexidade)
| Mudança | Risco |
|---|---|
| `useProfessional` retornar lista + team | Médio |
| `useAppointments` reagir ao profissional selecionado | Médio |

### Frontend — Novos (alta complexidade)
| Componente | Risco |
|---|---|
| `TeamManagementPage` — CRUD de staff | Médio |
| Step de seleção de profissional no `PublicBooking` | Médio |

### Frontend — Ajustes em existentes (baixa/média complexidade)
| Componente | Mudança | Risco |
|---|---|---|
| `ServiceManagement` | Checkboxes de profissionais | Baixo |
| `AvailabilityManager` | Seletor de profissional | Baixo |
| `ScheduleModule` | Seletor + visão consolidada | Médio |
| `NewAppointmentPage` | Dropdown de profissional | Baixo |

---

## 9. O Que NÃO Muda

- Lógica de cálculo de slots disponíveis (já usa `professional_id`)
- Pagamentos, WhatsApp, lembretes, clientes, cupons
- Estrutura de `availability_slots` e `blocked_times`
- Estrutura de `appointments`
- Autenticação (staff não tem login próprio na v1)

---

## 10. Decisões Fechadas

| Questão | Decisão |
|---|---|
| Link público | Único por conta, cliente escolhe profissional |
| Serviços | Centralizados na conta, vínculo N:N com profissionais |
| Horários | Cada profissional tem os seus (já suportado pelo banco) |
| Staff tem login? | Não na v1 — admin gerencia tudo |
| Limites de agendamentos | Compartilhados por conta |
| Contas Free/Start | Sem mudança de comportamento |
