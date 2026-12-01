-- Migration: Create appointment_status_history table
-- Purpose: Track all status changes and actions on appointments (reschedule, cancel, etc)
-- Date: 2026-02-22

-- Create the appointment_status_history table
CREATE TABLE IF NOT EXISTS appointment_status_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('reschedule', 'cancel', 'confirm', 'complete')),
  old_status TEXT NOT NULL,
  new_status TEXT NOT NULL,
  metadata JSONB, -- Additional data about the change (old/new dates, times, etc)
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by TEXT -- Can be 'client', 'professional', 'system'
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_appointment_status_history_appointment_id 
  ON appointment_status_history(appointment_id);

CREATE INDEX IF NOT EXISTS idx_appointment_status_history_created_at 
  ON appointment_status_history(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_appointment_status_history_action 
  ON appointment_status_history(action);

-- Add comment to table
COMMENT ON TABLE appointment_status_history IS 'Tracks all status changes and actions performed on appointments for audit purposes';

-- Add comments to columns
COMMENT ON COLUMN appointment_status_history.action IS 'Type of action: reschedule, cancel, confirm, complete';
COMMENT ON COLUMN appointment_status_history.metadata IS 'JSON data with action-specific details (e.g., old/new dates for reschedule)';
COMMENT ON COLUMN appointment_status_history.created_by IS 'Who triggered the action: client, professional, or system';
