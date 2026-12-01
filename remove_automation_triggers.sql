-- Remove problematic automation triggers that use old automation_logs schema
-- These triggers are trying to insert appointment_id which no longer exists

-- Drop the triggers first
DROP TRIGGER IF EXISTS after_appointment_insert ON appointments;
DROP TRIGGER IF EXISTS after_appointment_insert_schedule_reminder ON appointments;

-- Drop the trigger functions
DROP FUNCTION IF EXISTS trigger_create_confirmation_log();
DROP FUNCTION IF EXISTS trigger_schedule_reminder();

-- Verify triggers are removed
SELECT 
    trigger_name,
    event_object_table,
    action_statement
FROM information_schema.triggers 
WHERE event_object_table = 'appointments'
    AND trigger_schema = 'public';

-- Verify functions are removed
SELECT 
    routine_name,
    routine_type
FROM information_schema.routines 
WHERE routine_schema = 'public'
    AND routine_name IN ('trigger_create_confirmation_log', 'trigger_schedule_reminder');