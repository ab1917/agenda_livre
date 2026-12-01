# Instruções para Criar Tabela appointment_status_history

## Método 1: Via Supabase Dashboard (Recomendado)

1. Acesse o Supabase Dashboard: https://supabase.com/dashboard
2. Selecione seu projeto
3. Vá para **SQL Editor** no menu lateral
4. Clique em **New Query**
5. Cole o conteúdo do arquivo `CREATE_APPOINTMENT_STATUS_HISTORY_TABLE.sql`
6. Clique em **Run** para executar

## Método 2: Via psql (Linha de Comando)

```bash
# Obtenha as credenciais do banco no Supabase Dashboard > Settings > Database
psql -h [DB_HOST] -U postgres -d postgres -f CREATE_APPOINTMENT_STATUS_HISTORY_TABLE.sql
```

## Verificação

Após executar a migration, verifique se a tabela foi criada:

```sql
SELECT table_name, column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'appointment_status_history'
ORDER BY ordinal_position;
```

Resultado esperado:
- id (uuid)
- appointment_id (uuid)
- action (text)
- old_status (text)
- new_status (text)
- metadata (jsonb)
- created_at (timestamp with time zone)
- created_by (text)

## Estrutura da Tabela

A tabela `appointment_status_history` armazena o histórico de todas as mudanças de status dos agendamentos:

- **reschedule**: Quando um agendamento é reagendado
  - metadata: `{ old_date, old_time, new_date, new_time }`
  
- **cancel**: Quando um agendamento é cancelado
  - metadata: `{ cancelled_date, cancelled_time, reason? }`
  
- **confirm**: Quando um agendamento é confirmado
  - metadata: `{ confirmed_at }`
  
- **complete**: Quando um agendamento é marcado como concluído
  - metadata: `{ completed_at }`

## Índices Criados

- `idx_appointment_status_history_appointment_id`: Para buscar histórico por agendamento
- `idx_appointment_status_history_created_at`: Para ordenar por data
- `idx_appointment_status_history_action`: Para filtrar por tipo de ação
