-- Script para corrigir os erros de agendamento
-- Este script deve ser executado diretamente no editor SQL do Supabase

-- 1. Atualizar a view public_professionals para incluir user_id
-- Primeiro, remover a view existente
DROP VIEW IF EXISTS public_professionals;

-- Recriar a view com user_id incluído
CREATE VIEW public_professionals AS
SELECT 
  id,
  user_id,  -- Adicionar user_id
  name,
  slug,
  bio,
  avatar_url,
  phone,
  address,
  created_at,
  updated_at
FROM 
  professionals;

-- Garantir que a view seja acessível pelo cliente anônimo
GRANT SELECT ON public_professionals TO anon;

-- 2. Adicionar campo confirmation_code na tabela appointments
ALTER TABLE public.appointments 
ADD COLUMN IF NOT EXISTS confirmation_code TEXT;

-- Criar índice para o confirmation_code
CREATE INDEX IF NOT EXISTS idx_appointments_confirmation_code 
ON public.appointments(confirmation_code);

-- 3. Verificar e corrigir o relacionamento entre plan_limits e subscriptions
-- Primeiro, vamos verificar se existe uma foreign key entre plan_limits e subscriptions
-- Se não existir, vamos criar

-- Adicionar foreign key se não existir
DO $$
BEGIN
    -- Verificar se a foreign key já existe
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'plan_limits_subscription_fkey'
        AND table_name = 'plan_limits'
    ) THEN
        -- Adicionar a foreign key
        ALTER TABLE public.plan_limits 
        ADD CONSTRAINT plan_limits_subscription_fkey 
        FOREIGN KEY (user_id, plan_id) 
        REFERENCES public.subscriptions(user_id, plan_id);
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        -- Se der erro, pode ser que a estrutura seja diferente
        -- Vamos tentar uma abordagem alternativa
        RAISE NOTICE 'Erro ao criar foreign key: %', SQLERRM;
END $$;

-- 4. Atualizar a função checkPlanLimits para usar a função do banco
-- (isso será feito no código JavaScript)

-- 5. Função para gerar confirmation_code automaticamente
CREATE OR REPLACE FUNCTION generate_confirmation_code()
RETURNS TEXT AS $$
BEGIN
    RETURN UPPER(SUBSTRING(MD5(RANDOM()::TEXT) FROM 1 FOR 8));
END;
$$ LANGUAGE plpgsql;

-- 6. Trigger para gerar confirmation_code automaticamente
CREATE OR REPLACE FUNCTION set_confirmation_code()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.confirmation_code IS NULL THEN
        NEW.confirmation_code := generate_confirmation_code();
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Criar o trigger
DROP TRIGGER IF EXISTS appointments_set_confirmation_code ON public.appointments;
CREATE TRIGGER appointments_set_confirmation_code
    BEFORE INSERT ON public.appointments
    FOR EACH ROW
    EXECUTE FUNCTION set_confirmation_code();

-- Comentários para execução
-- Execute este script no editor SQL do Supabase para corrigir os problemas de agendamento