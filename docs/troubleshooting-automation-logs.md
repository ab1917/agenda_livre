# Troubleshooting: automation_logs Table Issues

## Problem

Error: `column "instance_name" does not exist` when trying to use the automation_logs table.

## Root Cause

The automation_logs table may have been created with an incomplete structure or the migration didn't run properly, missing the `instance_name` column.

## Solutions

### Solution 1: Run the Fix Script (Recommended)

1. **Connect to your Supabase database** using the SQL Editor in the Supabase Dashboard:
   - Go to https://supabase.com/dashboard
   - Select your project: `oujlbmfqsgwsxddgualz`
   - Navigate to **SQL Editor**

2. **Copy and paste the contents** of `fix_automation_logs.sql` into the SQL Editor

3. **Run the script** - this will:
   - Drop the existing table (if any)
   - Recreate it with the correct structure
   - Add all necessary indexes
   - Set up RLS policies
   - Verify the table structure

### Solution 2: Manual Table Creation

If you prefer to create the table manually:

```sql
-- 1. Drop existing table
DROP TABLE IF EXISTS public.automation_logs CASCADE;

-- 2. Create table with correct structure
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

-- 3. Add indexes
CREATE INDEX automation_logs_instance_name_idx ON public.automation_logs(instance_name);
CREATE INDEX automation_logs_professional_id_idx ON public.automation_logs(professional_id);
CREATE INDEX automation_logs_event_type_idx ON public.automation_logs(event_type);
CREATE INDEX automation_logs_created_at_idx ON public.automation_logs(created_at);
CREATE INDEX automation_logs_status_idx ON public.automation_logs(status);

-- 4. Enable RLS
ALTER TABLE public.automation_logs ENABLE ROW LEVEL SECURITY;
```

### Solution 3: Using Supabase CLI (If Available)

If you have Supabase CLI installed and configured:

```bash
# Reset and apply migrations
supabase db reset
supabase db push
```

### Solution 4: Add Missing Column (If Table Exists)

If the table exists but is missing the `instance_name` column:

```sql
-- Check current table structure
\d automation_logs;

-- Add missing column if needed
ALTER TABLE public.automation_logs 
ADD COLUMN IF NOT EXISTS instance_name text NOT NULL DEFAULT 'unknown';

-- Add index for the new column
CREATE INDEX IF NOT EXISTS automation_logs_instance_name_idx 
ON public.automation_logs(instance_name);
```

## Verification

After applying any solution, verify the table structure:

```sql
-- Check table structure
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'automation_logs'
ORDER BY ordinal_position;

-- Expected columns:
-- id, instance_name, event_type, event_data, professional_id, 
-- created_at, status, processed_at, error_message, metadata
```

## Testing

Test the table by inserting a sample record:

```sql
-- Insert test record
INSERT INTO public.automation_logs (
  instance_name,
  event_type,
  event_data,
  professional_id
) VALUES (
  'test_instance',
  'QRCODE_UPDATED',
  '{"test": true}'::jsonb,
  (SELECT id FROM public.professionals LIMIT 1)
);

-- Verify insertion
SELECT * FROM public.automation_logs WHERE instance_name = 'test_instance';

-- Clean up test data
DELETE FROM public.automation_logs WHERE instance_name = 'test_instance';
```

## Prevention

To prevent similar issues in the future:

1. **Always test migrations** in a development environment first
2. **Use transactions** when running multiple SQL statements
3. **Backup your database** before applying structural changes
4. **Verify table structure** after each migration

## RLS Policies

After creating the table, ensure these RLS policies are in place:

```sql
-- View policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies 
WHERE tablename = 'automation_logs';

-- Expected policies:
-- admins_can_view_all_automation_logs
-- professionals_can_view_own_automation_logs  
-- service_role_can_insert_automation_logs
-- service_role_can_update_automation_logs
```

## Contact Support

If you continue to experience issues:

1. Check the Supabase Dashboard for any error messages
2. Verify your database connection
3. Ensure you have the necessary permissions
4. Contact your database administrator

---

**Note**: Always backup your database before making structural changes!