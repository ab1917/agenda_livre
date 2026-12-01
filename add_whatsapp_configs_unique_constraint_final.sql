-- ✅ EXECUTAR NO SUPABASE SQL EDITOR
-- Adicionar constraint UNIQUE para prevenir futuros duplicados em whatsapp_configs

-- 1. Verificar se ainda há duplicados (deve retornar 0 linhas)
SELECT professional_id, COUNT(*) as count
FROM whatsapp_configs
GROUP BY professional_id
HAVING COUNT(*) > 1;

-- 2. Adicionar constraint UNIQUE
ALTER TABLE whatsapp_configs 
ADD CONSTRAINT whatsapp_configs_professional_id_unique 
UNIQUE (professional_id);

-- 3. Verificar se a constraint foi criada
SELECT constraint_name, constraint_type 
FROM information_schema.table_constraints 
WHERE table_name = 'whatsapp_configs' 
AND constraint_type = 'UNIQUE';

-- 4. Testar inserção de duplicado (deve falhar)
-- INSERT INTO whatsapp_configs (professional_id, confirmation_enabled, is_active) 
-- VALUES ('87aebc36-62b9-4481-bb3b-4b997b8149b2', true, true);
-- (Descomente para testar - deve retornar erro de violação de constraint)