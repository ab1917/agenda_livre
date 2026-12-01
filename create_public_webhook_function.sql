-- Criar função register_webhook_event no schema public para compatibilidade com RPC
CREATE OR REPLACE FUNCTION public.register_webhook_event(
  event_id TEXT,
  event_type TEXT, 
  event_data JSONB
)
RETURNS VOID AS $$
BEGIN
  -- Chamar a função do schema stripe
  PERFORM stripe.register_webhook_event(event_id, event_type, event_data);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Conceder permissões
GRANT EXECUTE ON FUNCTION public.register_webhook_event(TEXT, TEXT, JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION public.register_webhook_event(TEXT, TEXT, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.register_webhook_event(TEXT, TEXT, JSONB) TO anon;