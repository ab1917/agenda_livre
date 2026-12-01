-- Script para criar as funções necessárias para o webhook do Stripe

-- 1. Criar schema stripe se não existir
CREATE SCHEMA IF NOT EXISTS stripe;

-- 2. Criar tabela webhook_events se não existir
CREATE TABLE IF NOT EXISTS stripe.webhook_events (
    id SERIAL PRIMARY KEY,
    stripe_event_id TEXT UNIQUE NOT NULL,
    type TEXT NOT NULL,
    data JSONB NOT NULL,
    processed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Criar função register_webhook_event no schema stripe
CREATE OR REPLACE FUNCTION stripe.register_webhook_event(
  event_id TEXT,
  event_type TEXT,
  event_data JSONB
)
RETURNS VOID AS $$
BEGIN
  -- Inserir o evento na tabela de eventos
  INSERT INTO stripe.webhook_events (stripe_event_id, type, data)
  VALUES (event_id, event_type, event_data)
  ON CONFLICT (stripe_event_id) DO NOTHING;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Criar função register_webhook_event no schema public para compatibilidade com RPC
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

-- 5. Conceder permissões para as funções
GRANT EXECUTE ON FUNCTION stripe.register_webhook_event(TEXT, TEXT, JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION stripe.register_webhook_event(TEXT, TEXT, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION stripe.register_webhook_event(TEXT, TEXT, JSONB) TO anon;

GRANT EXECUTE ON FUNCTION public.register_webhook_event(TEXT, TEXT, JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION public.register_webhook_event(TEXT, TEXT, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.register_webhook_event(TEXT, TEXT, JSONB) TO anon;

-- 6. Conceder permissões na tabela
GRANT ALL ON stripe.webhook_events TO service_role;
GRANT SELECT, INSERT ON stripe.webhook_events TO authenticated;
GRANT SELECT, INSERT ON stripe.webhook_events TO anon;
GRANT USAGE ON SEQUENCE stripe.webhook_events_id_seq TO service_role;
GRANT USAGE ON SEQUENCE stripe.webhook_events_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE stripe.webhook_events_id_seq TO anon;

-- 7. Verificar se as funções foram criadas
SELECT 
    schemaname,
    functionname,
    definition
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname IN ('stripe', 'public')
AND p.proname = 'register_webhook_event';