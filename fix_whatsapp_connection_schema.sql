-- Fix whatsapp_connection table schema
-- Add missing columns that are being used in the code

-- Add missing columns to whatsapp_connection table
ALTER TABLE public.whatsapp_connection 
ADD COLUMN IF NOT EXISTS evolution_api_url TEXT,
ADD COLUMN IF NOT EXISTS evolution_api_key TEXT,
ADD COLUMN IF NOT EXISTS qr_code TEXT,
ADD COLUMN IF NOT EXISTS last_connected_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS error_message TEXT;

-- Update the database types to match the actual schema
COMMENT ON TABLE public.whatsapp_connection IS 'WhatsApp connection instances for professionals';
COMMENT ON COLUMN public.whatsapp_connection.evolution_api_url IS 'URL of the Evolution API instance';
COMMENT ON COLUMN public.whatsapp_connection.evolution_api_key IS 'API key for Evolution API authentication';
COMMENT ON COLUMN public.whatsapp_connection.qr_code IS 'QR code for WhatsApp connection (base64 or URL)';
COMMENT ON COLUMN public.whatsapp_connection.last_connected_at IS 'Timestamp of last successful connection';
COMMENT ON COLUMN public.whatsapp_connection.error_message IS 'Error message if connection failed';

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_whatsapp_connection_professional_id ON public.whatsapp_connection(professional_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_connection_instance_name ON public.whatsapp_connection(instance_name);
CREATE INDEX IF NOT EXISTS idx_whatsapp_connection_status ON public.whatsapp_connection(status);

-- Enable RLS if not already enabled
ALTER TABLE public.whatsapp_connection ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for data isolation
DROP POLICY IF EXISTS "professionals_can_manage_own_whatsapp_connection" ON public.whatsapp_connection;
CREATE POLICY "professionals_can_manage_own_whatsapp_connection"
ON public.whatsapp_connection
FOR ALL
TO authenticated
USING (
  professional_id IN (
    SELECT id FROM public.professionals 
    WHERE user_id = auth.uid()
  )
);

-- Allow service role to manage all connections (for Edge Functions)
DROP POLICY IF EXISTS "service_role_can_manage_whatsapp_connections" ON public.whatsapp_connection;
CREATE POLICY "service_role_can_manage_whatsapp_connections"
ON public.whatsapp_connection
FOR ALL
TO service_role
USING (true);

-- Grant necessary permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON public.whatsapp_connection TO authenticated;
GRANT ALL ON public.whatsapp_connection TO service_role;