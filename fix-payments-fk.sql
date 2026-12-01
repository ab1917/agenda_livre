-- Corrigir Foreign Key da tabela payments
-- booking_id deve referenciar appointments.id, não bookings.id

-- 1. Remover a foreign key antiga
ALTER TABLE payments
DROP CONSTRAINT IF EXISTS payments_booking_id_fkey;

-- 2. Adicionar a foreign key correta
ALTER TABLE payments
ADD CONSTRAINT payments_booking_id_fkey
FOREIGN KEY (booking_id)
REFERENCES appointments(id)
ON DELETE SET NULL;

-- Verificar
SELECT
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_name = 'payments'
  AND kcu.column_name = 'booking_id';
