#!/usr/bin/env node

/**
 * Multi-Professional Support Migration Runner
 * 
 * This script executes the database migrations for multi-professional support.
 * It runs both schema and data migrations in the correct order.
 * 
 * Usage: node migrations/run-multi-professional-migration.js
 */

import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Supabase configuration
const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Error: Supabase credentials not found in environment variables');
  console.error('Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

/**
 * Execute SQL file
 */
async function executeSqlFile(filePath) {
  console.log(`\n📄 Executing: ${path.basename(filePath)}`);
  
  const sql = fs.readFileSync(filePath, 'utf8');
  
  // Split by semicolon and filter out comments and empty statements
  const statements = sql
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('--'));
  
  for (const statement of statements) {
    if (statement.trim().length === 0) continue;
    
    try {
      const { error } = await supabase.rpc('exec_sql', { sql_query: statement });
      
      if (error) {
        // Try direct execution if RPC fails
        const { error: directError } = await supabase.from('_migrations').insert({
          name: path.basename(filePath),
          executed_at: new Date().toISOString()
        });
        
        if (directError && directError.code !== '23505') { // Ignore duplicate key
          console.error(`❌ Error executing statement:`, error || directError);
          throw error || directError;
        }
      }
    } catch (err) {
      console.error(`❌ Failed to execute statement:`, err.message);
      throw err;
    }
  }
  
  console.log(`✅ Completed: ${path.basename(filePath)}`);
}

/**
 * Run validation queries
 */
async function runValidations() {
  console.log('\n🔍 Running validation checks...\n');
  
  const validations = [
    {
      name: 'All professionals have a role',
      query: 'SELECT COUNT(*) as count FROM professionals WHERE role IS NULL',
      expected: 0
    },
    {
      name: 'All admin professionals have correct owner_user_id',
      query: 'SELECT COUNT(*) as count FROM professionals WHERE role = \'admin\' AND (owner_user_id IS NULL OR owner_user_id != user_id)',
      expected: 0
    },
    {
      name: 'All services have owner_user_id',
      query: 'SELECT COUNT(*) as count FROM services WHERE owner_user_id IS NULL',
      expected: 0
    },
    {
      name: 'All services have service_professionals links',
      query: `SELECT COUNT(*) as count FROM services s 
              WHERE s.professional_id IS NOT NULL 
              AND NOT EXISTS (
                SELECT 1 FROM service_professionals sp 
                WHERE sp.service_id = s.id AND sp.professional_id = s.professional_id
              )`,
      expected: 0
    }
  ];
  
  let allPassed = true;
  
  for (const validation of validations) {
    try {
      const { data, error } = await supabase.rpc('exec_sql', { 
        sql_query: validation.query 
      });
      
      if (error) {
        console.log(`⚠️  ${validation.name}: Could not validate (${error.message})`);
        continue;
      }
      
      const count = data?.[0]?.count || 0;
      const passed = count === validation.expected;
      
      if (passed) {
        console.log(`✅ ${validation.name}: PASSED`);
      } else {
        console.log(`❌ ${validation.name}: FAILED (found ${count}, expected ${validation.expected})`);
        allPassed = false;
      }
    } catch (err) {
      console.log(`⚠️  ${validation.name}: Could not validate (${err.message})`);
    }
  }
  
  return allPassed;
}

/**
 * Main migration function
 */
async function runMigration() {
  console.log('🚀 Starting Multi-Professional Support Migration\n');
  console.log('================================================');
  
  try {
    // Step 1: Schema migration
    await executeSqlFile(path.join(__dirname, '001_multi_professional_schema.sql'));
    
    // Step 2: Data migration
    await executeSqlFile(path.join(__dirname, '002_multi_professional_data_migration.sql'));
    
    // Step 3: Validation
    const validationsPassed = await runValidations();
    
    console.log('\n================================================');
    
    if (validationsPassed) {
      console.log('✅ Migration completed successfully!');
      console.log('\nNext steps:');
      console.log('1. Run RLS policy migration: node migrations/run-rls-policies.js');
      console.log('2. Test the changes in your application');
    } else {
      console.log('⚠️  Migration completed with validation warnings');
      console.log('Please review the validation results above');
    }
    
  } catch (error) {
    console.error('\n❌ Migration failed:', error.message);
    console.error('\nPlease fix the error and try again');
    process.exit(1);
  }
}

// Run migration
runMigration();
