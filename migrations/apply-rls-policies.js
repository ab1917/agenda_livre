import pg from 'pg';
import { readFileSync } from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pg;

async function applyRLSPolicies() {
  const client = new Client({
    connectionString: process.env.DIRECT_URL
  });

  try {
    console.log('🔌 Connecting to database...');
    await client.connect();
    console.log('✅ Connected successfully\n');

    console.log('📄 Applying RLS policies...');
    const sql = readFileSync('migrations/003_multi_professional_rls_policies.sql', 'utf8');
    
    await client.query(sql);
    console.log('✅ RLS policies applied successfully\n');

    // Validation: Check RLS is enabled
    console.log('🔍 Validating RLS configuration...\n');
    
    const rlsCheck = await client.query(`
      SELECT tablename, rowsecurity 
      FROM pg_tables 
      WHERE schemaname = 'public' 
      AND tablename IN ('professionals', 'services', 'service_professionals', 'appointments', 'availability_slots', 'blocked_times')
      ORDER BY tablename
    `);
    
    console.log('RLS Status:');
    rlsCheck.rows.forEach(row => {
      const status = row.rowsecurity ? '✅ ENABLED' : '❌ DISABLED';
      console.log(`  ${row.tablename}: ${status}`);
    });
    
    // Count policies per table
    const policyCount = await client.query(`
      SELECT tablename, COUNT(*) as policy_count
      FROM pg_policies
      WHERE schemaname = 'public'
      AND tablename IN ('professionals', 'services', 'service_professionals', 'appointments', 'availability_slots', 'blocked_times')
      GROUP BY tablename
      ORDER BY tablename
    `);
    
    console.log('\nPolicy Count:');
    policyCount.rows.forEach(row => {
      console.log(`  ${row.tablename}: ${row.policy_count} policies`);
    });
    
    console.log('\n✅ RLS policies migration completed successfully!');
    
  } catch (error) {
    console.error('❌ Error applying RLS policies:', error.message);
    console.error('Details:', error);
    throw error;
  } finally {
    await client.end();
  }
}

applyRLSPolicies();
