-- Create RPC functions for WhatsApp integration
-- These functions bypass RLS issues and provide clean interfaces

-- Function to check WhatsApp connection status
CREATE OR REPLACE FUNCTION check_whatsapp_connection(prof_id UUID)
RETURNS TABLE (
  status TEXT,
  phone_number TEXT,
  instance_name TEXT
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    wc.status,
    wc.phone_number,
    wc.instance_name
  FROM whatsapp_connection wc
  WHERE wc.professional_id = prof_id
    AND wc.status = 'connected';
END;
$$;

-- Function to check WhatsApp reminder configuration
CREATE OR REPLACE FUNCTION check_whatsapp_reminder_config(prof_id UUID)
RETURNS TABLE (
  reminder_enabled BOOLEAN,
  is_active BOOLEAN
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    wc.reminder_enabled,
    wc.is_active
  FROM whatsapp_configs wc
  WHERE wc.professional_id = prof_id
    AND wc.is_active = true
    AND wc.reminder_enabled = true;
END;
$$;

-- Function to get complete WhatsApp status
CREATE OR REPLACE FUNCTION get_whatsapp_status(prof_id UUID)
RETURNS TABLE (
  status TEXT,
  phone_number TEXT,
  confirmation_enabled BOOLEAN,
  reminder_enabled BOOLEAN,
  is_active BOOLEAN
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    conn.status,
    conn.phone_number,
    COALESCE(conf.confirmation_enabled, false) as confirmation_enabled,
    COALESCE(conf.reminder_enabled, false) as reminder_enabled,
    COALESCE(conf.is_active, false) as is_active
  FROM whatsapp_connection conn
  LEFT JOIN whatsapp_configs conf ON conf.professional_id = conn.professional_id
  WHERE conn.professional_id = prof_id;
END;
$$;

-- Function to log WhatsApp automation events
CREATE OR REPLACE FUNCTION log_whatsapp_event(
  p_instance_name TEXT,
  p_professional_id UUID,
  p_event_type TEXT,
  p_status TEXT,
  p_event_data JSONB DEFAULT '{}'::JSONB,
  p_metadata JSONB DEFAULT '{}'::JSONB
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  log_id UUID;
BEGIN
  INSERT INTO automation_logs (
    instance_name,
    professional_id,
    event_type,
    status,
    event_data,
    metadata
  ) VALUES (
    p_instance_name,
    p_professional_id,
    p_event_type,
    p_status,
    p_event_data,
    p_metadata
  ) RETURNING id INTO log_id;
  
  RETURN log_id;
END;
$$;

-- Function to get WhatsApp automation statistics
CREATE OR REPLACE FUNCTION get_whatsapp_stats(prof_id UUID, days_back INTEGER DEFAULT 30)
RETURNS TABLE (
  total_sent BIGINT,
  total_failed BIGINT,
  success_rate NUMERIC,
  pending_reminders BIGINT
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*) FILTER (WHERE status = 'sent') as total_sent,
    COUNT(*) FILTER (WHERE status = 'failed') as total_failed,
    CASE 
      WHEN COUNT(*) > 0 THEN 
        ROUND((COUNT(*) FILTER (WHERE status = 'sent')::NUMERIC / COUNT(*)::NUMERIC) * 100, 1)
      ELSE 0
    END as success_rate,
    COUNT(*) FILTER (WHERE event_type = 'reminder' AND status = 'scheduled') as pending_reminders
  FROM automation_logs
  WHERE professional_id = prof_id
    AND created_at >= NOW() - INTERVAL '1 day' * days_back;
END;
$$;

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION check_whatsapp_connection(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION check_whatsapp_reminder_config(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_whatsapp_status(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION log_whatsapp_event(TEXT, UUID, TEXT, TEXT, JSONB, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION get_whatsapp_stats(UUID, INTEGER) TO authenticated;

-- Grant execute permissions to service role (for Edge Functions)
GRANT EXECUTE ON FUNCTION check_whatsapp_connection(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION check_whatsapp_reminder_config(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION get_whatsapp_status(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION log_whatsapp_event(TEXT, UUID, TEXT, TEXT, JSONB, JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION get_whatsapp_stats(UUID, INTEGER) TO service_role;