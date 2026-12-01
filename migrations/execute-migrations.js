#!/usr/bin/env node

/**
 * Execute Multi-Professional Migrations using PostgreSQL client
 * Uses DATABASE_URL from .env file
 */

import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const { Client } = pg;

// Get database URL from environment
const databaseUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error('❌ Error: DATABASE_URL or DIRECT_URL not found in .env file');
  process.exit(1);
}

console.log('🚀 Starting Multi-Professional Support Migration\n');
console.log('================================================\n');

/**
 * Execute SQL file
 */
async function executeSqlFile(client, filePath) {
  console.log(`📄 Executing: ${path.basename(filePath)}`);
  
  const sql = fs.readFileSync(filePath, 'utf8');
  
  try {
    await client.query(sql);
    console.log(`✅ Completed: ${path.basename(filePath)}\n`);
    return true;
  } catch (error) {
    console.error(`❌ Error executing ${path.basename(filePath)}:`, error.message);
    return false;
  }
}

/**
 * Run validation queries
 */
async function runValidations(client) {
  console.log('🔍 Running validation checks...\n');
  
  const validations = [
    {
      name: 'All professionals have a role',
      query: 'SELECT COUNT(*) as count FROM professionals WHERE role IS NULL',
      expected: '0'
    },
    {
      name: 'All admin professionals have correct owner_user_id',
      query: `SELECT COUNT(*) as count FROM professionals 
              WHERE role = 'admin' AND (owner_user_id IS NULL OR owner_user_id != user_id)`,
      expected: '0'
    },
    {
      name: 'All services have owner_user_id',
      query: 'SELECT COUNT(*) as count FROM services WHERE owner_user_id IS NULL',
      expected: '0'
    },
    {
      name: 'All services have service_professionals links',
      query: `SELECT COUNT(*) as count FROM services s 
              WHERE s.professional_id IS NOT NULL 
              AND NOT EXISTS (
                SELECT 1 FROM service_professionals sp 
                WHERE sp.service_id = s.id AND sp.professional_id = s.professional_id
              )`,
      expected: '0'
    }
  ];
  
  let allPassed = true;
  
  for (const validation of validations) {
    try {
      const result = await client.query(validation.query);
      const count = result.rows[0]?.count || '0';
      const passed = count === validation.expected;
      
      if (passed) {
        console.log(`✅ ${validation.name}: PASSED`);
      } else {
        console.log(`❌ ${validation.name}: FAILED (found ${count}, expected ${validation.expected})`);
        allPassed = false;
      }
    } catch (error) {
      console.log(`⚠️  ${validation.name}: Could not validate (${error.message})`);
    }
  }
  
  return allPassed;
}

/**
 * Main migration function
 */
async function runMigration() {
  const client = new Client({
    connectionString: databaseUrl,
    ssl: {
      rejectUnauthorized: false
    }
  });
  
  try {
    // Connect to database
    console.log('🔌 Connecting to database...\n');
    await client.connect();
    console.log('✅ Connected successfully\n');
    
    // Step 1: Schema migration
    const schemaSuccess = await executeSqlFile(
      client,
      path.join(__dirname, '001_multi_professional_schema.sql')
    );
    
    if (!schemaSuccess) {
      throw new Error('Schema migration failed');
    }
    
    // Step 2: Data migration
    const dataSuccess = await executeSqlFile(
      client,
      path.join(__dirname, '002_multi_professional_data_migration.sql')
    );
    
    if (!dataSuccess) {
      throw new Error('Data migration failed');
    }
    
    // Step 3: Validation
    const validationsPassed = await runValidations(client);
    
    console.log('\n================================================');
    
    if (validationsPassed) {
      console.log('✅ Migration completed successfully!');
      console.log('\nNext steps:');
      console.log('1. Apply RLS policies (Task 2)');
      console.log('2. Test the changes in your application');
    } else {
      console.log('⚠️  Migration completed with validation warnings');
      console.log('Please review the validation results above');
    }
    
  } catch (error) {
    console.error('\n❌ Migration failed:', error.message);
    console.error('\nPlease fix the error and try again');
    process.exit(1);
  } finally {
    await client.end();
  }
}

// Run migration
runMigration();
