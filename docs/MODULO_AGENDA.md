# Documentação do Módulo Agenda - Agenda Livre

## 1. Visão Geral e Arquitetura

O **Módulo de Agenda** é o componente central da plataforma Agenda Livre, responsável por conectar a disponibilidade dos profissionais com a demanda de agendamento dos clientes. O sistema foi projetado para atender dois perfis de usuário distintos com interfaces otimizadas para cada contexto.

### Arquitetura do Sistema

A solução utiliza uma arquitetura moderna e escalável:

- **Frontend:** Desenvolvido em **React** com **Vite**, utilizando **TypeScript** para tipagem estática e **Tailwind CSS** para estilização.
- **Gerenciamento de Estado:** Utiliza Hooks customizados (ex: `useAppointments`, `useProfessional`) combinados com **React Query** para cache, sincronização em segundo plano e otimização de requisições.
- **Backend & Banco de Dados:** **Supabase** (PostgreSQL) gerencia a persistência de dados, autenticação e regras de negócio complexas através de RPCs (Remote Procedure Calls).
- **Integrações Externas:**
    - **Evolution API:** Para envio de notificações automáticas via WhatsApp.
    - **Stripe/Mercado Pago:** Para processamento de pagamentos online.

## 2. Funcionalidade do Link Público (Fluxo do Cliente)

O link público (`/agenda/:slug`) atua como um cartão de visitas interativo e funcional para o profissional. O fluxo foi desenhado como um "wizard" passo a passo, priorizando a conversão e a facilidade de uso, especialmente em dispositivos móveis.

### Etapas do Agendamento:

1.  **Identificação e Carregamento:**
    - O sistema captura o `slug` da URL.
    - Busca os dados do profissional (Bio, Foto, Endereço).
    - Caso o profissional não seja encontrado, uma tela de "404 Personalizado" é exibida.

2.  **Seleção de Serviços:**
    - O cliente visualiza a lista de serviços ativos.
    - Cada serviço exibe claramente o preço e a duração estimada.

3.  **Seleção de Data e Horário (Core Logic):**
    - **Calendário Interativo:** O cliente seleciona o dia desejado.
    - **Cálculo de Disponibilidade (`fetchAvailableSlots`):**
        - O algoritmo cruza três fontes de dados em tempo real:
            1.  Configurações de jornada de trabalho (`availability_slots`).
            2.  Agendamentos já existentes (`appointments`).
            3.  Duração do serviço selecionado.
        - O resultado é uma lista de horários (`TimeSlotButton`) que mostra visualmente o que está livre, ocupado ou reservado.

4.  **Identificação do Cliente:**
    - Formulário simplificado solicitando Nome e WhatsApp (obrigatórios) e Email (opcional).

5.  **Pagamento e Confirmação:**
    - O sistema cria o agendamento com status inicial `pending`.
    - Opções de pagamento são apresentadas (se configuradas pelo profissional).
    - Um código de confirmação único é gerado.

6.  **Notificações Automáticas:**
    - Disparo imediato de confirmação via WhatsApp para o cliente e notificação para o profissional.

## 3. Funcionalidade Interna (Gestão do Profissional)

O módulo interno (`ScheduleModule`) é o painel de controle do profissional, focado em produtividade e gestão eficiente.

### Componentes Principais:

- **Calendário Unificado (`UnifiedCalendar`):**
    - Visualizações alternáveis: Mensal, Semanal e Lista.
    - Sistema de cores semânticas para status (Verde: Confirmado, Amarelo: Pendente, Vermelho: Cancelado).
    
- **Gestor de Disponibilidade (`AvailabilityManager`):**
    - Interface para configuração granular dos dias e horários de atendimento.
    - Definição de intervalos entre atendimentos e duração padrão.

- **Controle de Limites:**
    - Validação em tempo real (`checkPlanLimits`) que impede a criação de agendamentos se o limite do plano atual for excedido.

- **Ferramentas de Marketing:**
    - Gerador de QR Code nativo para compartilhamento rápido do link de agendamento.

## 4. Design e UX (User Experience)

O design system é construído sobre a biblioteca **Shadcn/UI**, garantindo uma interface limpa, acessível e consistente.

### Destaques de UX:

- **Mobile-First:**
    - Detecção automática de dispositivo (`useMobileDetection`).
    - Adaptação de componentes para toque (botões maiores, inputs otimizados) através de containers responsivos.
    
- **Feedback Visual:**
    - Uso de "Toasts" para feedback imediato de ações.
    - Skeletons e Spinners para indicar carregamento, evitando a sensação de travamento.

- **Acessibilidade:**
    - Alto contraste em elementos chave.
    - Navegação clara e hierarquia visual bem definida.

## 5. Resumo Técnico

| Camada | Arquivo/Componente Principal | Descrição |
| :--- | :--- | :--- |
| **Rota Pública** | `src/pages/PublicBookingPage.tsx` | Container principal da página de agendamento externo. |
| **Componente Público** | `src/components/PublicBooking.tsx` | Lógica do wizard de agendamento e seleção de slots. |
| **Rota Interna** | `src/components/ScheduleModule.tsx` | Painel administrativo da agenda do profissional. |
| **Banco de Dados** | `appointments`, `services`, `availability_slots` | Tabelas principais do Supabase envolvidas. |
| **Notificações** | `useWhatsAppIntegration` | Hook para integração com a Evolution API. |
