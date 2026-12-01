-- ============================================================================
-- Multi-Professional Support - RLS Policies Migration
-- ============================================================================
-- This script creates Row Level Security policies for multi-professional support
-- 
-- Tables covered:
-- 1. professionals - Admin/staff access control
-- 2. services - Service ownership and visibility
-- 3. service_professionals - Professional-service link management
-- 4. appointments - Appointment access by role
-- 5. availability_slots - Availability management by role
-- 6. blocked_times - Blocked times management by role
--
-- Execution: Run via migrations/execute-migrations.js
-- ============================================================================

-- ============================================================================
-- 1. PROFESSIONALS TABLE POLICIES
-- ============================================================================

-- Drop existing policies that might conflict
DROP POLICY IF EXISTS "Users can view own professional profile" ON professionals;
DROP POLICY IF EXISTS "Users can update own professional profile" ON professionals;
DROP POLICY IF EXISTS "Public can view active professionals" ON professionals;

-- Enable RLS on professionals table
ALTER TABLE professionals ENABLE ROW LEVEL SECURITY;

-- Policy: Admin views all professionals in their account (admin + staff)
CREATE POLICY "admin_view_team" ON professionals FOR SELECT
  USING (
    user_id = auth.uid() OR 
    owner_user_id = auth.uid()
  );

-- Policy: Staff can view their own record
CREATE POLICY "staff_view_self" ON professionals FOR SELECT
  USING (user_id = auth.uid());

-- Policy: Admin can insert staff members
CREATE POLICY "admin_insert_staff" ON professionals FOR INSERT
  WITH CHECK (
    owner_user_id = auth.uid() AND 
    role = 'staff'
  );

-- Policy: Admin can update staff members and their own profile
CREATE POLICY "admin_update_team" ON professionals FOR UPDATE
  USING (
    user_id = auth.uid() OR 
    owner_user_id = auth.uid()
  )
  WITH CHECK (
    user_id = auth.uid() OR 
    owner_user_id = auth.uid()
  );

-- Policy: Admin can delete staff members (soft delete via is_active)
CREATE POLICY "admin_delete_staff" ON professionals FOR DELETE
  USING (
    owner_user_id = auth.uid() AND 
    role = 'staff'
  );

-- Policy: Public can view active professionals for booking
CREATE POLICY "public_view_active_professionals" ON professionals FOR SELECT
  USING (is_active = true);

-- ============================================================================
-- 2. SERVICES TABLE POLICIES
-- ============================================================================

-- Drop existing policies that might conflict
DROP POLICY IF EXISTS "Users can view own services" ON services;
DROP POLICY IF EXISTS "Users can insert own services" ON services;
DROP POLICY IF EXISTS "Users can update own services" ON services;
DROP POLICY IF EXISTS "Users can delete own services" ON services;
DROP POLICY IF EXISTS "Public can view active services" ON services;

-- Enable RLS on services table
ALTER TABLE services ENABLE ROW LEVEL SECURITY;

-- Policy: Admin manages their services (all operations)
CREATE POLICY "admin_manage_services" ON services FOR ALL
  USING (owner_user_id = auth.uid())
  WITH CHECK (owner_user_id = auth.uid());

-- Policy: Staff can view services from their account
CREATE POLICY "staff_view_services" ON services FOR SELECT
  USING (
    owner_user_id IN (
      SELECT owner_user_id FROM professionals WHERE user_id = auth.uid()
    )
  );

-- Policy: Public can view active services for booking
CREATE POLICY "public_view_active_services" ON services FOR SELECT
  USING (is_active = true);

-- ============================================================================
-- 3. SERVICE_PROFESSIONALS TABLE POLICIES
-- ============================================================================

-- Enable RLS on service_professionals table
ALTER TABLE service_professionals ENABLE ROW LEVEL SECURITY;

-- Policy: Admin manages service-professional links
CREATE POLICY "admin_manage_links" ON service_professionals FOR ALL
  USING (
    service_id IN (
      SELECT id FROM services WHERE owner_user_id = auth.uid()
    )
  )
  WITH CHECK (
    service_id IN (
      SELECT id FROM services WHERE owner_user_id = auth.uid()
    )
  );

-- Policy: Staff can view their own links
CREATE POLICY "staff_view_own_links" ON service_professionals FOR SELECT
  USING (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  );

-- Policy: Public can view links for booking
CREATE POLICY "public_view_links" ON service_professionals FOR SELECT
  USING (true);

-- ============================================================================
-- 4. APPOINTMENTS TABLE POLICIES
-- ============================================================================

-- Drop existing policies that might conflict
DROP POLICY IF EXISTS "Users can view own appointments" ON appointments;
DROP POLICY IF EXISTS "Users can insert own appointments" ON appointments;
DROP POLICY IF EXISTS "Users can update own appointments" ON appointments;
DROP POLICY IF EXISTS "Users can delete own appointments" ON appointments;

-- Enable RLS on appointments table
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

-- Policy: Admin views all appointments for their team
CREATE POLICY "admin_view_team_appointments" ON appointments FOR SELECT
  USING (
    professional_id IN (
      SELECT id FROM professionals 
      WHERE user_id = auth.uid() OR owner_user_id = auth.uid()
    )
  );

-- Policy: Staff views only their own appointments
CREATE POLICY "staff_view_own_appointments" ON appointments FOR SELECT
  USING (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  );

-- Policy: Admin creates appointments for any team member
CREATE POLICY "admin_create_team_appointments" ON appointments FOR INSERT
  WITH CHECK (
    professional_id IN (
      SELECT id FROM professionals 
      WHERE user_id = auth.uid() OR owner_user_id = auth.uid()
    )
  );

-- Policy: Staff creates only their own appointments
CREATE POLICY "staff_create_own_appointments" ON appointments FOR INSERT
  WITH CHECK (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  );

-- Policy: Admin updates appointments for their team
CREATE POLICY "admin_update_team_appointments" ON appointments FOR UPDATE
  USING (
    professional_id IN (
      SELECT id FROM professionals 
      WHERE user_id = auth.uid() OR owner_user_id = auth.uid()
    )
  )
  WITH CHECK (
    professional_id IN (
      SELECT id FROM professionals 
      WHERE user_id = auth.uid() OR owner_user_id = auth.uid()
    )
  );

-- Policy: Staff updates only their own appointments
CREATE POLICY "staff_update_own_appointments" ON appointments FOR UPDATE
  USING (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  );

-- Policy: Admin deletes appointments for their team
CREATE POLICY "admin_delete_team_appointments" ON appointments FOR DELETE
  USING (
    professional_id IN (
      SELECT id FROM professionals 
      WHERE user_id = auth.uid() OR owner_user_id = auth.uid()
    )
  );

-- Policy: Staff deletes only their own appointments
CREATE POLICY "staff_delete_own_appointments" ON appointments FOR DELETE
  USING (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  );

-- Policy: Public can create appointments (booking flow)
CREATE POLICY "public_create_appointments" ON appointments FOR INSERT
  WITH CHECK (true);

-- ============================================================================
-- 5. AVAILABILITY_SLOTS TABLE POLICIES
-- ============================================================================

-- Drop existing policies that might conflict
DROP POLICY IF EXISTS "Users can view own availability" ON availability_slots;
DROP POLICY IF EXISTS "Users can insert own availability" ON availability_slots;
DROP POLICY IF EXISTS "Users can update own availability" ON availability_slots;
DROP POLICY IF EXISTS "Users can delete own availability" ON availability_slots;
DROP POLICY IF EXISTS "Public can view availability" ON availability_slots;

-- Enable RLS on availability_slots table
ALTER TABLE availability_slots ENABLE ROW LEVEL SECURITY;

-- Policy: Admin manages availability for all team members
CREATE POLICY "admin_manage_team_availability" ON availability_slots FOR ALL
  USING (
    professional_id IN (
      SELECT id FROM professionals 
      WHERE user_id = auth.uid() OR owner_user_id = auth.uid()
    )
  )
  WITH CHECK (
    professional_id IN (
      SELECT id FROM professionals 
      WHERE user_id = auth.uid() OR owner_user_id = auth.uid()
    )
  );

-- Policy: Staff manages only their own availability
CREATE POLICY "staff_manage_own_availability" ON availability_slots FOR ALL
  USING (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  );

-- Policy: Public can view availability for booking
CREATE POLICY "public_view_availability" ON availability_slots FOR SELECT
  USING (true);

-- ============================================================================
-- 6. BLOCKED_TIMES TABLE POLICIES
-- ============================================================================

-- Drop existing policies that might conflict
DROP POLICY IF EXISTS "Users can view own blocked times" ON blocked_times;
DROP POLICY IF EXISTS "Users can insert own blocked times" ON blocked_times;
DROP POLICY IF EXISTS "Users can update own blocked times" ON blocked_times;
DROP POLICY IF EXISTS "Users can delete own blocked times" ON blocked_times;
DROP POLICY IF EXISTS "Public can view blocked times" ON blocked_times;

-- Enable RLS on blocked_times table
ALTER TABLE blocked_times ENABLE ROW LEVEL SECURITY;

-- Policy: Admin manages blocked times for all team members
CREATE POLICY "admin_manage_team_blocks" ON blocked_times FOR ALL
  USING (
    professional_id IN (
      SELECT id FROM professionals 
      WHERE user_id = auth.uid() OR owner_user_id = auth.uid()
    )
  )
  WITH CHECK (
    professional_id IN (
      SELECT id FROM professionals 
      WHERE user_id = auth.uid() OR owner_user_id = auth.uid()
    )
  );

-- Policy: Staff manages only their own blocked times
CREATE POLICY "staff_manage_own_blocks" ON blocked_times FOR ALL
  USING (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    professional_id IN (
      SELECT id FROM professionals WHERE user_id = auth.uid()
    )
  );

-- Policy: Public can view blocked times for booking
CREATE POLICY "public_view_blocks" ON blocked_times FOR SELECT
  USING (true);

-- ============================================================================
-- VALIDATION QUERIES
-- ============================================================================

-- These queries can be used to validate the policies are working correctly
-- Run them manually after applying the migration

-- 1. Check that all tables have RLS enabled
-- SELECT tablename, rowsecurity 
-- FROM pg_tables 
-- WHERE schemaname = 'public' 
-- AND tablename IN ('professionals', 'services', 'service_professionals', 'appointments', 'availability_slots', 'blocked_times');

-- 2. List all policies created
-- SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
-- FROM pg_policies
-- WHERE schemaname = 'public'
-- AND tablename IN ('professionals', 'services', 'service_professionals', 'appointments', 'availability_slots', 'blocked_times')
-- ORDER BY tablename, policyname;

-- 3. Count policies per table
-- SELECT tablename, COUNT(*) as policy_count
-- FROM pg_policies
-- WHERE schemaname = 'public'
-- AND tablename IN ('professionals', 'services', 'service_professionals', 'appointments', 'availability_slots', 'blocked_times')
-- GROUP BY tablename
-- ORDER BY tablename;
