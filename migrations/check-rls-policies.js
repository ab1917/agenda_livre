import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pg;

async function checkPolicies() {
  const client = new Client({
    connectionString: process.env.DIRECT_URL
  });

  try {
    await client.connect();
    
    // Check RLS status
    const rlsStatus = await client.query(`
      SELECT tablename, rowsecurity 
      FROM pg_tables 
      WHERE schemaname = 'public' 
      AND tablename IN ('professionals', 'services', 'service_professionals', 'appointments', 'availability_slots', 'blocked_times')
      ORDER BY tablename
    `);
    
    console.log('RLS Status:');
    console.log('===========\n');
    rlsStatus.rows.forEach(row => {
      const status = row.rowsecurity ? '✅ ENABLED' : '❌ DISABLED';
      console.log(`${row.tablename}: ${status}`);
    });
    
    // Check policies
    const result = await client.query(`
      SELECT tablename, policyname, cmd
      FROM pg_policies
      WHERE schemaname = 'public'
      AND tablename IN ('professionals', 'services', 'service_professionals', 'appointments', 'availability_slots', 'blocked_times')
      ORDER BY tablename, policyname
    `);
    
    console.log('\n\nExisting RLS Policies:');
    console.log('======================\n');
    
    let currentTable = '';
    result.rows.forEach(row => {
      if (row.tablename !== currentTable) {
        currentTable = row.tablename;
        console.log(`\n${row.tablename}:`);
      }
      console.log(`  - ${row.policyname} (${row.cmd})`);
    });
    
    // Count policies per table
    const counts = await client.query(`
      SELECT tablename, COUNT(*) as policy_count
      FROM pg_policies
      WHERE schemaname = 'public'
      AND tablename IN ('professionals', 'services', 'service_professionals', 'appointments', 'availability_slots', 'blocked_times')
      GROUP BY tablename
      ORDER BY tablename
    `);
    
    console.log('\n\nPolicy Count Summary:');
    console.log('====================\n');
    counts.rows.forEach(row => {
      console.log(`${row.tablename}: ${row.policy_count} policies`);
    });
    
  } finally {
    await client.end();
  }
}

checkPolicies();
