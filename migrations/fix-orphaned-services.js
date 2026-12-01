#!/usr/bin/env node

/**
 * Fix orphaned services (services without owner_user_id or professional_id)
 */

import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pg;
const databaseUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;

async function fixOrphanedServices() {
  const client = new Client({
    connectionString: databaseUrl,
    ssl: { rejectUnauthorized: false }
  });
  
  try {
    await client.connect();
    console.log('🔍 Investigating orphaned services...\n');
    
    // Find services without owner_user_id
    const orphanedResult = await client.query(`
      SELECT id, name, professional_id, owner_user_id
      FROM services
      WHERE owner_user_id IS NULL
    `);
    
    console.log(`Found ${orphanedResult.rows.length} services without owner_user_id:\n`);
    orphanedResult.rows.forEach(row => {
      console.log(`- Service ID: ${row.id}`);
      console.log(`  Name: ${row.name}`);
      console.log(`  professional_id: ${row.professional_id || 'NULL'}\n`);
    });
    
    if (orphanedResult.rows.length === 0) {
      console.log('✅ No orphaned services found!');
      return;
    }
    
    // Try to find a valid admin professional to assign these services to
    const adminResult = await client.query(`
      SELECT id, user_id, name
      FROM professionals
      WHERE role = 'admin'
      LIMIT 1
    `);
    
    if (adminResult.rows.length === 0) {
      console.log('❌ No admin professional found to assign orphaned services');
      console.log('Please create an admin professional first');
      return;
    }
    
    const admin = adminResult.rows[0];
    console.log(`\n📝 Will assign orphaned services to admin: ${admin.name} (${admin.user_id})\n`);
    
    // Update orphaned services
    const updateResult = await client.query(`
      UPDATE services
      SET owner_user_id = $1
      WHERE owner_user_id IS NULL
      RETURNING id, name
    `, [admin.user_id]);
    
    console.log(`✅ Updated ${updateResult.rows.length} services with owner_user_id\n`);
    
    // Create service_professionals links for these services
    const linkResult = await client.query(`
      INSERT INTO service_professionals (service_id, professional_id)
      SELECT id, $1
      FROM services
      WHERE owner_user_id = $2
        AND NOT EXISTS (
          SELECT 1 FROM service_professionals sp
          WHERE sp.service_id = services.id
        )
      RETURNING service_id
    `, [admin.id, admin.user_id]);
    
    console.log(`✅ Created ${linkResult.rows.length} service_professionals links\n`);
    
    console.log('✅ All orphaned services have been fixed!');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await client.end();
  }
}

fixOrphanedServices();
