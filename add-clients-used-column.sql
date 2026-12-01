-- Adicionar coluna clients_used na tabela plan_limits
ALTER TABLE plan_limits 
ADD COLUMN IF NOT EXISTS clients_used INTEGER DEFAULT 0;

-- Atualizar valores existentes com a contagem real de clientes
UPDATE plan_limits pl
SET clients_used = (
  SELECT COUNT(*)
  FROM clients c
  WHERE c.user_id = pl.user_id
)
WHERE clients_used = 0 OR clients_used IS NULL;

-- Verificar resultado
SELECT 
  user_id,
  clients_used,
  clients_limit,
  ROUND((clients_used::NUMERIC / NULLIF(clients_limit, 0)) * 100, 2) as percentage
FROM plan_limits
ORDER BY created_at DESC
LIMIT 10;
