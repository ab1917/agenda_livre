-- Script para corrigir a função increment_appointment_count
-- Este script deve ser executado diretamente no editor SQL do Supabase

-- Recriar a função increment_appointment_count
CREATE OR REPLACE FUNCTION public.increment_appointment_count(p_user_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_limit_id UUID;
  v_appointments_limit INTEGER;
  v_appointments_used INTEGER;
BEGIN
  -- Obter o ID do limite do plano atual do usuário
  SELECT pl.id, pl.appointments_limit, pl.appointments_used
  INTO v_limit_id, v_appointments_limit, v_appointments_used
  FROM public.plan_limits pl
  JOIN public.subscriptions s ON pl.plan_id = s.plan_id AND pl.user_id = s.user_id
  WHERE s.user_id = p_user_id AND s.status = 'active'
  ORDER BY s.created_at DESC
  LIMIT 1;
  
  -- Verificar se o usuário ainda tem agendamentos disponíveis
  IF v_limit_id IS NULL OR v_appointments_used >= v_appointments_limit THEN
    RETURN FALSE;
  END IF;
  
  -- Incrementar o contador de agendamentos
  UPDATE public.plan_limits
  SET appointments_used = appointments_used + 1
  WHERE id = v_limit_id;
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Conceder permissões para todos os roles necessários
GRANT EXECUTE ON FUNCTION public.increment_appointment_count TO authenticated;
GRANT EXECUTE ON FUNCTION public.increment_appointment_count TO anon;
GRANT EXECUTE ON FUNCTION public.increment_appointment_count TO service_role;

-- Verificar se a função foi criada corretamente
SELECT 
  p.proname as function_name,
  p.prosecdef as security_definer,
  p.proacl as permissions
FROM pg_proc p
WHERE p.proname = 'increment_appointment_count';

-- Testar a função com um usuário existente
-- Substitua o UUID abaixo por um usuário real do seu banco
SELECT public.increment_appointment_count('612985af-b040-4c72-8d78-ccbe038973b1');