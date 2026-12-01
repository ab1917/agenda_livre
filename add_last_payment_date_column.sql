-- Adicionar coluna last_payment_date na tabela plan_limits
-- Esta coluna armazenará a data do último pagamento para calcular o próximo ciclo de cobrança

ALTER TABLE plan_limits 
ADD COLUMN IF NOT EXISTS last_payment_date TIMESTAMP WITH TIME ZONE;

-- Comentário explicativo
COMMENT ON COLUMN plan_limits.last_payment_date IS 'Data do último pagamento realizado. Usado para calcular o próximo ciclo de cobrança mantendo o mesmo dia do mês.';

-- Criar índice para melhorar performance das consultas
CREATE INDEX IF NOT EXISTS idx_plan_limits_last_payment_date 
ON plan_limits(last_payment_date) 
WHERE last_payment_date IS NOT NULL;

-- Atualizar registros existentes usando created_at como base inicial
-- (apenas para registros que não têm a data definida)
UPDATE plan_limits 
SET last_payment_date = created_at 
WHERE last_payment_date IS NULL 
  AND created_at IS NOT NULL;

-- Verificar os resultados
SELECT 
  user_id,
  plan_name,
  created_at,
  last_payment_date,
  current_period_start,
  current_period_end
FROM plan_limits 
ORDER BY created_at DESC 
LIMIT 10;