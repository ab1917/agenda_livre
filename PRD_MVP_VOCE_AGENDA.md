# 📄 Documento de Requisitos do Produto (PRD) - MVP
## Produto: Você Agenda - Sistema de Agendamento Inteligente

### 1. Visão Geral do Produto
O **Você Agenda** é uma plataforma SaaS (Software as a Service) multi-tenant focada em facilitar o agendamento de serviços para profissionais autônomos, clínicas e salões. O sistema oferece uma página pública de agendamento para os clientes finais, integrada com notificações automatizadas via WhatsApp e pagamentos (Stripe/Mercado Pago), além de um painel de gestão completo para o profissional e um painel administrativo (Super Admin) para o dono da plataforma.

### 2. Público-Alvo
- **Profissionais / Lojistas (Tenants):** Cabeleireiros, barbeiros, dentistas, psicólogos, esteticistas, etc.
- **Clientes Finais:** Pessoas que desejam agendar serviços com os profissionais.
- **Administradores da Plataforma:** Gestores do modelo SaaS (Super Admin).

### 3. Funcionalidades Core (MVP)

#### 3.1. Visão do Cliente Final (Link Público)
- **Página de Agendamento:** Interface mobile-first (responsiva) e otimizada.
- **Seleção de Serviços:** Lista de serviços disponíveis com preços e duração.
- **Seleção de Horários:** Calendário dinâmico mostrando apenas slots de horários livres, respeitando a duração do serviço e horário de funcionamento do profissional.
- **Formulário de Cadastro:** Coleta de nome, e-mail e telefone (WhatsApp).
- **Gestão do Próprio Agendamento:** Link exclusivo via WhatsApp para o cliente confirmar, reagendar ou cancelar sem precisar criar conta (protegido por `confirmation_code` e RPCs seguras).

#### 3.2. Visão do Profissional (Dashboard)
- **Autenticação e Perfil:** Login seguro e configuração de perfil (horários de trabalho, dias de folga, foto, link personalizado).
- **Gestão de Serviços:** Cadastro, edição e exclusão de serviços (nome, duração, valor).
- **Gestão de Agendamentos:** Visualização em calendário ou lista. Alteração de status (pendente, confirmado, concluído, cancelado).
- **Dashboard de Métricas:** Faturamento estimado, quantidade de agendamentos e clientes.
- **Clientes:** Histórico de clientes que já agendaram.

#### 3.3. Visão do Super Admin (Gestão SaaS)
- **Dashboard Global:** Métricas gerais da plataforma (MRR, total de assinantes, novos usuários, taxa de retenção).
- **Gestão de Usuários/Tenants:** Visualização de todos os profissionais cadastrados, ativação/inativação de contas.
- **Gestão de Assinaturas (Planos):** Controle de planos (Free, Pro, Premium) e integrações de pagamento.
- **Monitoramento:** Logs de sistema e status dos webhooks/notificações.

#### 3.4. Notificações e Integrações
- **WhatsApp (Evolution API):** Disparo de mensagens automáticas de confirmação, lembrete, reagendamento e cancelamento.
- **Pagamentos:** Preparação e integração de infraestrutura para Stripe / Mercado Pago.

### 4. Arquitetura Técnica e Stack
- **Frontend:** React.js + Vite, TypeScript, Tailwind CSS, shadcn/ui.
- **Backend (API/Workers):** Node.js (Express) para Webhooks, manipulação do Evolution API e rotinas de agendamento, gerenciado via PM2.
- **Banco de Dados e Auth:** Supabase (PostgreSQL, Supabase Auth).
- **Segurança (RLS e RPC):** Row Level Security (RLS) ativo para garantir isolamento de dados entre os tenants. Funções RPC (`SECURITY DEFINER`) para permitir ações seguras de clientes anônimos no banco de dados.

### 5. Fluxos Críticos
1. **Agendamento:** Cliente acessa link público -> Escolhe Serviço -> Escolhe Data/Hora (disponível) -> Insere Dados -> Sistema salva no banco -> Dispara WhatsApp de confirmação.
2. **Reagendamento/Cancelamento Externo:** Cliente clica no link recebido via WhatsApp -> Sistema valida UUID e `confirmation_code` via RPC -> Atualiza banco -> Libera slot anterior -> Notifica profissional e cliente.

### 6. Regras de Negócio e Restrições
- **Conflito de Horários:** O sistema não pode permitir dois agendamentos no mesmo slot de tempo para o mesmo profissional.
- **Isolamento de Dados (Tenant):** Um profissional NUNCA pode ter acesso aos clientes, serviços ou faturamento de outro profissional (Garantido pelo RLS do Postgres).
- **Ações Anônimas:** Clientes sem login só podem alterar agendamentos caso possuam a exata combinação de ID e Código de Confirmação gerado no momento do agendamento.