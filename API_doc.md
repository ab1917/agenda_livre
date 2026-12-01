# 🔌 Documentação da API - Você Agenda

Esta documentação descreve as interfaces de comunicação do sistema **Você Agenda**. A aplicação utiliza uma arquitetura híbrida, composta por uma API Node.js (Express) para tratamento de webhooks e integrações de terceiros, e o Supabase (PostgREST + RPCs) para a API principal de dados do Frontend.

---

## 1. Endpoints Base

- **API Interna (Node.js):** `http://localhost:3000/api` (ou domínio principal em produção)
- **Supabase API:** `https://[PROJECT_ID].supabase.co/rest/v1`

---

## 2. Autenticação e Segurança

A maior parte da comunicação com o banco de dados é feita diretamente pelo Frontend usando o cliente do Supabase. 
- **Autenticação:** Baseada em JWT (JSON Web Tokens).
- **Autorização (RLS):** O banco de dados aplica regras de Row Level Security. O token JWT define qual "Tenant" (profissional) ou cliente está fazendo a requisição.
- **Ações Anônimas:** Ações sensíveis feitas por clientes não logados (como cancelar ou reagendar) utilizam um `confirmation_code` e funções RPC no formato `SECURITY DEFINER` para contornar o RLS de forma segura.

---

## 3. API Node.js (Express Server)

Estes endpoints são expostos pelo arquivo `server.cjs` e rodam sob o processo PM2.

### 3.1. Webhooks da Evolution API (WhatsApp)
Recebe atualizações de status de conexão da instância do WhatsApp via Evolution API.

- **URL:** `/api/evolution-api/connection-status/:instanceName`
- **Método:** `POST`
- **Rate Limit:** 300 requisições a cada 15 minutos (por IP).
- **Parâmetros de Rota:**
  - `instanceName` (string): Nome da instância do WhatsApp configurada.
- **Corpo da Requisição (Payload):** Recebe o payload padrão da Evolution API contendo dados do status (`state`).
- **Respostas:**
  - `200 OK`: `{"status": "success", "message": "Webhook processado"}`
  - `500 Internal Server Error`: `{"status": "error", "message": "Erro interno..."}`

### 3.2. Health Check
Verifica se o servidor Node.js está online e respondendo.

- **URL:** `/api/health`
- **Método:** `GET`
- **Respostas:**
  - `200 OK`: `{"status": "UP", "timestamp": "2026-05-03T10:00:00.000Z", "uptime": 120.5}`

### 3.3. Teste de Conexão com Banco
Valida a comunicação entre o servidor Express e o Supabase.

- **URL:** `/api/test-db`
- **Método:** `GET`
- **Respostas:**
  - `200 OK`: `{"status": "success", "message": "Conexão com Supabase estabelecida...", "data": [...]}`
  - `500 Internal Server Error`: Caso as chaves estejam ausentes ou incorretas.

---

## 4. API Supabase (RPCs / Serverless)

Estas funções são expostas via Supabase Remote Procedure Calls (RPCs). Elas abstraem lógicas complexas e de segurança no banco de dados.

### 4.1. Cancelar Agendamento (Link Público)
Permite ao cliente final cancelar seu agendamento usando o código de confirmação.

- **RPC:** `cancel_appointment_by_code`
- **Parâmetros:**
  - `p_id` (UUID): ID do agendamento.
  - `p_code` (Text): Código de confirmação gerado na criação.
- **Retorno:**
  - `{"success": true}`
  - `{"success": false, "error": "Mensagem de erro explicativa"}`
- **Efeitos Colaterais:** Atualiza o status para `cancelled` e cria um log na tabela `appointment_status_history`.

### 4.2. Reagendar Agendamento (Link Público)
Permite ao cliente final reagendar seu horário.

- **RPC:** `reschedule_appointment_by_code`
- **Parâmetros:**
  - `p_id` (UUID): ID do agendamento.
  - `p_code` (Text): Código de confirmação.
  - `p_new_date` (Date): Nova data no formato `YYYY-MM-DD`.
  - `p_new_time` (Time): Novo horário no formato `HH:MM`.
- **Retorno:**
  - `{"success": true}`
  - `{"success": false, "error": "Mensagem de erro explicativa"}`
- **Efeitos Colaterais:** Atualiza `appointment_date`, `appointment_time` e o status para `confirmed`. Salva log histórico.

### 4.3. Confirmar Agendamento (Link Público)
Permite ao cliente final confirmar presença antecipadamente.

- **RPC:** `confirm_appointment_by_code`
- **Parâmetros:**
  - `p_id` (UUID): ID do agendamento.
  - `p_code` (Text): Código de confirmação.
- **Retorno:**
  - `{"success": true}`
  - `{"success": false, "error": "Mensagem de erro explicativa"}`
- **Efeitos Colaterais:** Atualiza o status para `confirmed` e salva log histórico.

### 4.4. Incrementar Contagem de Agendamentos
Utilizado para fins estatísticos ou limites de uso do plano do profissional.

- **RPC:** `increment_appointment_count`
- **Parâmetros:**
  - `p_user_id` (UUID): ID do usuário/profissional.
- **Retorno:** Void.

---

## 5. Webhooks e Cron Jobs (Arquitetura)

### 5.1. Lembretes Automáticos (Cron)
A classe `ReminderScheduler` (em `src/services/reminder/ReminderScheduler.cjs`) é inicializada pelo `server.cjs` e atua de forma passiva buscando no banco (via polling) agendamentos que acontecerão em X horas para disparar a notificação via WhatsApp (Evolution API).

### 5.2. Stripe / Mercado Pago (Futuro)
As rotas de webhook para provedores de pagamento estão previstas e seguirão o mesmo padrão de segurança da rota do Evolution API, com validação de assinatura de webhook (`Signature Verification`).