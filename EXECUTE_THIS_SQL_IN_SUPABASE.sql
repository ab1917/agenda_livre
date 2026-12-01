-- ============================================================================
-- CORREÇÃO FINAL DO WEBHOOK DO STRIPE
-- Execute este SQL completo no painel do Supabase (SQL Editor)
-- ============================================================================

-- 1. CRIAR TABELA WEBHOOK_EVENTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.webhook_events (
  id BIGSERIAL PRIMARY KEY,
  event_id TEXT UNIQUE NOT NULL,
  event_type TEXT NOT NULL,
  event_data JSONB NOT NULL,
  processed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_webhook_events_event_id ON public.webhook_events(event_id);
CREATE INDEX IF NOT EXISTS idx_webhook_events_event_type ON public.webhook_events(event_type);
CREATE INDEX IF NOT EXISTS idx_webhook_events_created_at ON public.webhook_events(created_at);

-- Habilitar RLS
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;

-- Política para service_role
DROP POLICY IF EXISTS "Service role can manage webhook_events" ON public.webhook_events;
CREATE POLICY "Service role can manage webhook_events" ON public.webhook_events
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================================================
-- 2. CRIAR SCHEMA STRIPE E FUNÇÃO DE REDIRECIONAMENTO
-- ============================================================================

-- Criar schema stripe se não existir
CREATE SCHEMA IF NOT EXISTS stripe;

-- Criar função stripe.register_webhook_event com assinatura incorreta
-- que redireciona para a função correta
CREATE OR REPLACE FUNCTION stripe.register_webhook_event(
  event_data JSONB,
  event_id TEXT,
  event_type TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Log da chamada para debug
  RAISE NOTICE 'stripe.register_webhook_event chamada com: event_id=%, event_type=%, event_data=%', event_id, event_type, event_data;
  
  -- Redirecionar para a função correta com ordem correta dos parâmetros
  PERFORM public.register_webhook_event(event_id, event_type, event_data);
END;
$$;

-- Conceder permissões para a função stripe.register_webhook_event
GRANT EXECUTE ON FUNCTION stripe.register_webhook_event(JSONB, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION stripe.register_webhook_event(JSONB, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION stripe.register_webhook_event(JSONB, TEXT, TEXT) TO anon;

-- ============================================================================
-- 3. VERIFICAR/CRIAR FUNÇÃO PUBLIC.REGISTER_WEBHOOK_EVENT
-- ============================================================================

-- Remover função existente se houver conflito de parâmetros
DROP FUNCTION IF EXISTS public.register_webhook_event(TEXT, TEXT, JSONB);

-- Criar função public.register_webhook_event com novos nomes de parâmetros
CREATE OR REPLACE FUNCTION public.register_webhook_event(
  p_event_id TEXT,
  p_event_type TEXT,
  p_event_data JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Inserir evento na tabela webhook_events
  INSERT INTO public.webhook_events (event_id, event_type, event_data)
  VALUES (p_event_id, p_event_type, p_event_data)
  ON CONFLICT (event_id) DO UPDATE SET
    event_type = EXCLUDED.event_type,
    event_data = EXCLUDED.event_data,
    updated_at = NOW();
  
  -- Log para debug
  RAISE NOTICE 'Evento registrado: % - %', p_event_id, p_event_type;
END;
$$;

-- Conceder permissões para a função public.register_webhook_event
GRANT EXECUTE ON FUNCTION public.register_webhook_event(TEXT, TEXT, JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION public.register_webhook_event(TEXT, TEXT, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.register_webhook_event(TEXT, TEXT, JSONB) TO anon;

-- ============================================================================
-- 4. TESTE DAS FUNÇÕES
-- ============================================================================

-- Testar função public.register_webhook_event
SELECT public.register_webhook_event(
  'evt_test_public_' || extract(epoch from now()),
  'test.public',
  '{"test": true, "source": "public_function"}'::jsonb
);

-- Testar função stripe.register_webhook_event
SELECT stripe.register_webhook_event(
  '{"test": true, "source": "stripe_function"}'::jsonb,
  'evt_test_stripe_' || extract(epoch from now()),
  'test.stripe'
);

-- Verificar eventos registrados
SELECT 
  event_id,
  event_type,
  event_data,
  created_at
FROM public.webhook_events 
WHERE event_type LIKE 'test.%'
ORDER BY created_at DESC
LIMIT 10;

-- ============================================================================
-- INSTRUÇÕES FINAIS
-- ============================================================================

/*
🎯 APÓS EXECUTAR ESTE SQL:

1. ✅ Verifique se não há erros na execução acima
2. ✅ Confirme que os testes mostraram eventos registrados
3. ✅ Execute o redeploy das Edge Functions:
   ./deploy_edge_functions.sh
4. ✅ Teste o webhook com eventos reais do Stripe
5. ✅ Monitore os logs do Supabase e do Stripe

🔧 PROBLEMAS RESOLVIDOS:
- ✅ Tabela webhook_events criada
- ✅ Função stripe.register_webhook_event criada com assinatura correta
- ✅ Redirecionamento para public.register_webhook_event
- ✅ Permissões configuradas
- ✅ Políticas RLS configuradas

📝 NOTA:
A função stripe.register_webhook_event aceita parâmetros na ordem:
(event_data, event_id, event_type)
e redireciona para public.register_webhook_event na ordem correta:
(event_id, event_type, event_data)
*/
-- Código para criar as tabelas já incluído
-- Tabela clients corrigida
-- Tabela clients com cláusula de segurança
CREATE TABLE IF NOT EXISTS clients (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id),
  name TEXT NOT NULL,
  email TEXT UNIQUE,
  phone VARCHAR(20),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Para tabela clients
CREATE POLICY "Clientes: Leitura administradores" ON public.clients
FOR SELECT USING (auth.role() = 'service_role');

-- Para tabela appointments
CREATE POLICY "Agendamentos: Acesso completo service_role" ON public.appointments
FOR ALL TO service_role USING (true);