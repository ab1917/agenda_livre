-- Migration: Multi-Professional Support Schema
-- Description: Add support for multiple professionals per account (Pro/Super Plus plans)
-- Date: 2026-03-16

-- ============================================================================
-- 1. Add team support fields to professionals table
-- ============================================================================

-- Add role field (admin or staff)
ALTER TABLE professionals
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'admin'
    CHECK (role IN ('admin', 'staff'));

-- Add owner_user_id (for staff, points to admin's user_id)
ALTER TABLE professionals
  ADD COLUMN IF NOT EXISTS owner_user_id UUID REFERENCES auth.users(id);

-- Add display_name (name shown in public booking)
ALTER TABLE professionals
  ADD COLUMN IF NOT EXISTS display_name TEXT;

-- Add is_active flag (for soft delete)
ALTER TABLE professionals
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_professionals_owner ON professionals(owner_user_id);
CREATE INDEX IF NOT EXISTS idx_professionals_role ON professionals(role);
CREATE INDEX IF NOT EXISTS idx_professionals_active ON professionals(is_active);

-- ============================================================================
-- 2. Add account ownership to services table
-- ============================================================================

-- Add owner_user_id (admin who owns the service)
ALTER TABLE services
  ADD COLUMN IF NOT EXISTS owner_user_id UUID REFERENCES auth.users(id);

-- Make professional_id optional (services belong to account, not individual professional)
ALTER TABLE services
  ALTER COLUMN professional_id DROP NOT NULL;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_services_owner ON services(owner_user_id);

-- ============================================================================
-- 3. Create service_professionals junction table (N:N relationship)
-- ============================================================================

CREATE TABLE IF NOT EXISTS service_professionals (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id      UUID NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  professional_id UUID NOT NULL REFERENCES professionals(id) ON DELETE CASCADE,
  created_at      TIMESTAMPTZ DEFAULT now(),
  UNIQUE (service_id, professional_id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_sp_service ON service_professionals(service_id);
CREATE INDEX IF NOT EXISTS idx_sp_professional ON service_professionals(professional_id);

-- ============================================================================
-- Migration complete
-- ============================================================================

-- Note: Data migration and RLS policies will be applied in separate scripts
