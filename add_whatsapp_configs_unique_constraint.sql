-- Adicionar constraint UNIQUE para evitar duplicados em whatsapp_configs
-- Execute este SQL no Supabase SQL Editor

-- 1. Verificar se já existe a constraint
SELECT constraint_name, constraint_type 
FROM information_schema.table_constraints 
WHERE table_name = 'whatsapp_configs' 
AND constraint_type = 'UNIQUE';

-- 2. Adicionar constraint UNIQUE se não existir
DO $$
BEGIN
    -- Verificar se a constraint já existe
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE table_name = 'whatsapp_configs' 
        AND constraint_name = 'whatsapp_configs_professional_id_unique'
    ) THEN
        -- Adicionar a constraint
        ALTER TABLE whatsapp_configs 
        ADD CONSTRAINT whatsapp_configs_professional_id_unique 
        UNIQUE (professional_id);
        
        RAISE NOTICE 'Constraint UNIQUE adicionada com sucesso';
    ELSE
        RAISE NOTICE 'Constraint UNIQUE já existe';
    END IF;
END $$;

-- 3. Verificar se a constraint foi criada
SELECT constraint_name, constraint_type 
FROM information_schema.table_constraints 
WHERE table_name = 'whatsapp_configs' 
AND constraint_type = 'UNIQUE';