# Multi-Professional Support Migration Guide

## Overview

This guide explains how to apply the database migrations for multi-professional support.

## Prerequisites

- Access to Supabase Dashboard SQL Editor
- OR PostgreSQL client (psql) with database credentials

## Migration Files

1. `001_multi_professional_schema.sql` - Schema changes (add columns, create tables)
2. `002_multi_professional_data_migration.sql` - Data migration (populate new fields)
3. `003_multi_professional_rls_policies.sql` - RLS policies (will be created next)

## Option 1: Using Supabase Dashboard (Recommended)

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Create a new query
4. Copy and paste the contents of `001_multi_professional_schema.sql`
5. Click **Run** to execute
6. Repeat steps 3-5 for `002_multi_professional_data_migration.sql`
7. Verify the migration by running the validation queries at the end of `002_multi_professional_data_migration.sql`

## Option 2: Using psql Command Line

```bash
# Set your database connection string
export DATABASE_URL="postgresql://postgres:[YOUR-PASSWORD]@[YOUR-PROJECT-REF].supabase.co:5432/postgres"

# Run schema migration
psql $DATABASE_URL -f migrations/001_multi_professional_schema.sql

# Run data migration
psql $DATABASE_URL -f migrations/002_multi_professional_data_migration.sql
```

## Validation

After running the migrations, execute these queries to verify:

```sql
-- Check: All professionals have a role
SELECT COUNT(*) FROM professionals WHERE role IS NULL;
-- Expected: 0

-- Check: All admin professionals have correct owner_user_id
SELECT COUNT(*) FROM professionals 
WHERE role = 'admin' AND (owner_user_id IS NULL OR owner_user_id != user_id);
-- Expected: 0

-- Check: All services have owner_user_id
SELECT COUNT(*) FROM services WHERE owner_user_id IS NULL;
-- Expected: 0

-- Check: All services have service_professionals links
SELECT COUNT(*) FROM services s 
WHERE s.professional_id IS NOT NULL 
  AND NOT EXISTS (
    SELECT 1 FROM service_professionals sp 
    WHERE sp.service_id = s.id AND sp.professional_id = s.professional_id
  );
-- Expected: 0
```

## Rollback (if needed)

If you need to rollback the migration:

```sql
-- Remove new columns from professionals
ALTER TABLE professionals DROP COLUMN IF EXISTS role;
ALTER TABLE professionals DROP COLUMN IF EXISTS owner_user_id;
ALTER TABLE professionals DROP COLUMN IF EXISTS display_name;
ALTER TABLE professionals DROP COLUMN IF EXISTS is_active;

-- Remove new column from services
ALTER TABLE services DROP COLUMN IF EXISTS owner_user_id;

-- Drop service_professionals table
DROP TABLE IF EXISTS service_professionals;

-- Restore professional_id NOT NULL constraint
ALTER TABLE services ALTER COLUMN professional_id SET NOT NULL;
```

## Next Steps

After successful migration:

1. Apply RLS policies (`003_multi_professional_rls_policies.sql`)
2. Test the application with the new schema
3. Deploy frontend changes

## Troubleshooting

### Migration fails with "column already exists"

The migrations are idempotent and safe to run multiple times. If a column already exists, the `IF NOT EXISTS` clause will skip it.

### Data validation fails

Check the specific validation query that failed and investigate the data. You may need to manually fix inconsistencies before proceeding.

### RLS policies block access

Make sure to apply the RLS policies in the correct order and test with different user roles (admin vs staff).
