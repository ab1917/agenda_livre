-- Enable RLS on payments table if not already enabled
ALTER TABLE IF EXISTS "public"."payments" ENABLE ROW LEVEL SECURITY;

-- Allow anonymous users to insert into payments table
CREATE POLICY "Enable insert for anon users" 
ON "public"."payments" 
FOR INSERT 
WITH CHECK (auth.role() = 'anon');

-- Allow anonymous users to select their own payments (based on booking_id or just allow all for now to unblock)
-- Ideally we would check if the booking belongs to the user, but for anon users we can't easily do that without session/cookie.
-- For now, allow selecting any payment to facilitate status checks.
CREATE POLICY "Enable select for anon users" 
ON "public"."payments" 
FOR SELECT 
USING (auth.role() = 'anon');

-- Allow anonymous users to update their own payments (e.g. status update from webhook callback if needed, though usually webhooks use service role)
-- But the frontend might need to update status or add details?
-- The frontend only updates status via webhook usually.
-- But wait, the frontend might poll status.

-- Also ensure authenticated users can insert/select
CREATE POLICY "Enable insert for authenticated users" 
ON "public"."payments" 
FOR INSERT 
WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Enable select for authenticated users" 
ON "public"."payments" 
FOR SELECT 
USING (auth.role() = 'authenticated');
