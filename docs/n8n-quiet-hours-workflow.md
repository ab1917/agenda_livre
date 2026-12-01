# Workflow n8n - Lembretes com Quiet Hours

## Descrição
Workflow automatizado que envia lembretes de agendamento, respeitando o horário noturno configurado (Quiet Hours) por cada profissional no fuso horário **America/Sao_Paulo**.

## Fluxo do Workflow

```
[Schedule Trigger (5 min)]
        │
        ├──> [Fetch Reminder Settings] ──> [Check Quiet Hours] ──> [IF NOT Quiet Hours]
        │                                              │
        │                                              ├─> FALSE ──> [Log Block] (Registra bloqueio)
        │                                              │
        │                                              └─> TRUE  ──> [Fetch Reminders to Send]
        │                                                                     │
        │                                                                     v
        │                                                       [Check Reminder Quiet Hours]
        │                                                                     │
        │                                                                     v
        │                                                               [IF Blocked]
        │                                                                     │
        │                                                  ┌──────────────────┴──────────────────┐
        │                                                  │                                     │
        │                                              TRUE (bloqueado)                     FALSE (enviar)
        │                                                  │                                     │
        │                                                  v                                     v
        │                                       [Reschedule Reminder]                    [Send Reminder]
        │                                                  │                                     │
        │                                                  v                                     v
        │                                          [Log Reschedule]                        [Mark Sent]
```

## Como Importar

1. Acesse seu n8n (`https://n8n.ab7digital.com.br/`)
2. Vá em **Workflows** → **Import from File**
3. Selecione o arquivo `n8n-workflows/agenda-livre-reminder-quiet-hours.json`
4. Clique em **Import**

## Variáveis de Ambiente Necessárias

Configure em **Settings → Variables**:

| Variável | Descrição |
|----------|-----------|
| `SUPABASE_URL` | URL do seu projeto Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Service Role Key do Supabase (NÃO a anon key) |
| `EVOLUTION_API_URL` | URL da Evolution API (ex: `https://evo.ab7digital.com.br`) |
| `EVOLUTION_API_KEY` | API Key da Evolution API |

## Comportamento

| Cenário | Resultado |
|---------|-----------|
| Horário dentro de quiet hours (20:00-06:00) | ⛔ Bloqueado + log registrado |
| Horário fora de quiet hours | ✅ Enviado normalmente |
| Lembrete individual agendado para horário bloqueado | 🔄 Reagendado para próximo horário válido (06:00) |

## Teste Manual

1. Configure o profissional com `quiet_hours_enabled = true` e `quiet_hours_start = '20:00:00'`, `quiet_hours_end = '06:00:00'`
2. Crie um agendamento de teste
3. Aguarde o trigger de 5 minutos rodar
4. Verifique os logs em `automation_logs` no Supabase

## Logs Gerados

O workflow gera logs na tabela `automation_logs`:
- `reminder_blocked`: Quando profissional está em quiet hours
- `reminder_rescheduled`: Quando um lembrete específico é reagendado
