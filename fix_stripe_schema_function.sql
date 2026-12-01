-- Criar schema stripe se não existir
CREATE SCHEMA IF NOT EXISTS stripe;

-- Criar função register_webhook_event no schema stripe.stripe para compatibilidade
CREATE OR REPLACE FUNCTION stripe.register_webhook_event(
  event_data JSONB,
  event_id TEXT,
  event_type TEXT
)
RETURNS VOID AS $$
BEGIN
  -- Chamar a função correta do schema public com parâmetros na ordem correta
  PERFORM public.register_webhook_event(event_id, event_type, event_data);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Conceder permissões
GRANT EXECUTE ON FUNCTION stripe.register_webhook_event(JSONB, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION stripe.register_webhook_event(JSONB, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION stripe.register_webhook_event(JSONB, TEXT, TEXT) TO anon;

-- Criar função no schema public.stripe para compatibilidade total
CREATE SCHEMA IF NOT EXISTS public;

-- Criar função register_webhook_event no namespace public.stripe
CREATE OR REPLACE FUNCTION public.stripe_register_webhook_event(
  event_data JSONB,
  event_id TEXT,
  event_type TEXT
)
RETURNS VOID AS $$
BEGIN
  -- Chamar a função correta do schema public com parâmetros na ordem correta
  PERFORM public.register_webhook_event(event_id, event_type, event_data);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Conceder permissões
GRANT EXECUTE ON FUNCTION public.stripe_register_webhook_event(JSONB, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.stripe_register_webhook_event(JSONB, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.stripe_register_webhook_event(JSONB, TEXT, TEXT) TO anon;