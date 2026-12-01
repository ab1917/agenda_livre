-- Corrigir constraint da tabela appointments
-- O erro indica que o status não está seguindo o constraint definido

-- Primeiro, vamos verificar quais são os valores válidos permitidos
SELECT 
    conname as constraint_name,
    pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint 
WHERE conrelid = 'appointments'::regclass 
AND contype = 'c';

-- Remover o constraint atual se existir
ALTER TABLE appointments DROP CONSTRAINT IF EXISTS appointments_status_check;

-- Adicionar o constraint correto com todos os status válidos
ALTER TABLE appointments ADD CONSTRAINT appointments_status_check 
CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed', 'no_show', 'rescheduled'));

-- Verificar se há registros com status inválidos
SELECT DISTINCT status, COUNT(*) 
FROM appointments 
GROUP BY status;

-- Atualizar registros com status inválidos para 'pending'
UPDATE appointments 
SET status = 'pending' 
WHERE status NOT IN ('pending', 'confirmed', 'cancelled', 'completed', 'no_show', 'rescheduled');