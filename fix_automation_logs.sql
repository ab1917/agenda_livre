-- Fix automation_logs table structure
-- This script will recreate the table with the correct columns

-- Drop existing table if it exists
DROP TABLE IF EXISTS public.automation_logs CASCADE;

-- Create automation_logs table with correct structure
CREATE TABLE public.automation_logs (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  instance_name text NOT NULL,
  event_type text NOT NULL,
  event_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  professional_id uuid REFERENCES public.professionals(id) ON DELETE CASCADE,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'pending',
  processed_at timestamp with time zone,
  error_message text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb
);

-- Add indexes for faster queries
CREATE INDEX automation_logs_instance_name_idx ON public.automation_logs(instance_name);
CREATE INDEX automation_logs_professional_id_idx ON public.automation_logs(professional_id);
CREATE INDEX automation_logs_event_type_idx ON public.automation_logs(event_type);
CREATE INDEX automation_logs_created_at_idx ON public.automation_logs(created_at);
CREATE INDEX automation_logs_status_idx ON public.automation_logs(status);

-- Enable RLS
ALTER TABLE public.automation_logs ENABLE ROW LEVEL SECURITY;

-- Create RLS policies

-- Allow admins to see all logs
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

-- Allow professionals to see only their own logs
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

-- Allow service role to insert logs
CREATE POLICY "service_role_can_insert_automation_logs"
  ON public.automation_logs
  FOR INSERT
  TO service_role
  WITH CHECK (true);

-- Allow service role to update logs
CREATE POLICY "service_role_can_update_automation_logs"
  ON public.automation_logs
  FOR UPDATE
  TO service_role
  USING (true);

-- Add table comment
COMMENT ON TABLE public.automation_logs IS 'Logs for automation events by WhatsApp instance';

-- Verify table structure
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'automation_logs'
ORDER BY ordinal_position;