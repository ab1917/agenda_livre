-- Script para corrigir a estrutura da tabela automation_logs
-- Este script alinha a estrutura da tabela com a migração mais recente

-- 1. Dropar a tabela existente e recriar com a estrutura correta
DROP TABLE IF EXISTS public.automation_logs CASCADE;

-- 2. Recriar a tabela com a estrutura atualizada
CREATE TABLE public.automation_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  instance_name TEXT NOT NULL,
  event_type TEXT NOT NULL,
  event_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  professional_id UUID REFERENCES public.professionals(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'pending',
  processed_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- 3. Adicionar índices para melhor performance
CREATE INDEX IF NOT EXISTS automation_logs_instance_name_idx ON public.automation_logs(instance_name);
CREATE INDEX IF NOT EXISTS automation_logs_professional_id_idx ON public.automation_logs(professional_id);
CREATE INDEX IF NOT EXISTS automation_logs_event_type_idx ON public.automation_logs(event_type);
CREATE INDEX IF NOT EXISTS automation_logs_created_at_idx ON public.automation_logs(created_at);
CREATE INDEX IF NOT EXISTS automation_logs_status_idx ON public.automation_logs(status);

-- 4. Habilitar RLS
ALTER TABLE public.automation_logs ENABLE ROW LEVEL SECURITY;

-- 5. Políticas de segurança
-- Permitir que admins vejam todos os logs
CREATE POLICY "admins_can_view_all_automation_logs"
  ON public.automation_logs
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Permitir que profissionais vejam apenas seus próprios logs
CREATE POLICY "professionals_can_view_own_automation_logs"
  ON public.automation_logs
  FOR SELECT
  TO authenticated
  USING (
    professional_id = (
      SELECT id FROM public.professionals
      WHERE user_id = auth.uid()
    )
  );

-- Permitir que service role insira logs
CREATE POLICY "service_role_can_insert_automation_logs"
  ON public.automation_logs
  FOR INSERT
  TO service_role
  WITH CHECK (true);

-- Permitir que service role atualize logs
CREATE POLICY "service_role_can_update_automation_logs"
  ON public.automation_logs
  FOR UPDATE
  TO service_role
  USING (true);

-- 6. Comentário na tabela
COMMENT ON TABLE public.automation_logs IS 'Logs para eventos de automação por instância WhatsApp';

-- 7. Conceder permissões
GRANT SELECT ON public.automation_logs TO authenticated;
GRANT ALL ON public.automation_logs TO service_role;