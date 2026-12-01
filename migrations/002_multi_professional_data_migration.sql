-- Migration: Multi-Professional Support Data Migration
-- Description: Migrate existing data to multi-professional model
-- Date: 2026-03-16
-- Idempotent: Safe to run multiple times

-- ============================================================================
-- 1. Set role='admin' for all existing professionals
-- ============================================================================

UPDATE professionals
SET role = 'admin'
WHERE role IS NULL OR role = 'admin';

-- Set owner_user_id = user_id for admin professionals
UPDATE professionals
SET owner_user_id = user_id
WHERE role = 'admin' AND owner_user_id IS NULL;

-- ============================================================================
-- 2. Set owner_user_id in services table
-- ============================================================================

-- Link services to their account's admin user_id
UPDATE services s
SET owner_user_id = p.user_id
FROM professionals p
WHERE s.professional_id = p.id
  AND s.owner_user_id IS NULL;

-- ============================================================================
-- 3. Create service_professionals links for existing services
-- ============================================================================

-- Insert links only if they don't already exist (idempotent)
-- AND only if the professional_id references a valid professional
INSERT INTO service_professionals (service_id, professional_id)
SELECT s.id, s.professional_id
FROM services s
INNER JOIN professionals p ON s.professional_id = p.id
WHERE s.professional_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM service_professionals sp
    WHERE sp.service_id = s.id AND sp.professional_id = s.professional_id
  );

-- ============================================================================
-- 4. Validation queries (run after migration to verify)
-- ============================================================================

-- Check: All professionals have a role
-- SELECT COUNT(*) FROM professionals WHERE role IS NULL;
-- Expected: 0

-- Check: All admin professionals have owner_user_id = user_id
-- SELECT COUNT(*) FROM professionals WHERE role = 'admin' AND owner_user_id != user_id;
-- Expected: 0

-- Check: All services have owner_user_id
-- SELECT COUNT(*) FROM services WHERE owner_user_id IS NULL;
-- Expected: 0

-- Check: All services with professional_id have a service_professionals link
-- SELECT COUNT(*) FROM services s
-- WHERE s.professional_id IS NOT NULL
--   AND NOT EXISTS (
--     SELECT 1 FROM service_professionals sp
--     WHERE sp.service_id = s.id AND sp.professional_id = s.professional_id
--   );
-- Expected: 0

-- ============================================================================
-- Migration complete
-- ============================================================================
