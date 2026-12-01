-- Script para adicionar o campo appointment_id à tabela automation_logs

-- Verificar se a tabela existe
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'automation_logs') THEN
    -- Verificar se a coluna já existe
    IF NOT EXISTS (SELECT FROM information_schema.columns 
                   WHERE table_schema = 'public' AND table_name = 'automation_logs' AND column_name = 'appointment_id') THEN
      -- Adicionar a coluna appointment_id
      ALTER TABLE public.automation_logs
      ADD COLUMN appointment_id UUID REFERENCES public.appointments(id) ON DELETE CASCADE;
      
      -- Adicionar índice para melhorar performance
      CREATE INDEX IF NOT EXISTS automation_logs_appointment_id_idx ON public.automation_logs(appointment_id);
      
      RAISE NOTICE 'Coluna appointment_id adicionada com sucesso à tabela automation_logs';
    ELSE
      RAISE NOTICE 'A coluna appointment_id já existe na tabela automation_logs';
    END IF;
  ELSE
    RAISE NOTICE 'A tabela automation_logs não existe no banco de dados';
  END IF;
END
$$;

-- Verificar a estrutura atualizada da tabela
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'automation_logs'
ORDER BY ordinal_position;