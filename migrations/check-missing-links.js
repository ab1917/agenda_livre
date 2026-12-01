#!/usr/bin/env node

import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pg;
const databaseUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;

async function checkMissingLinks() {
  const client = new Client({
    connectionString: databaseUrl,
    ssl: { rejectUnauthorized: false }
  });
  
  try {
    await client.connect();
    
    const result = await client.query(`
      SELECT s.id, s.name, s.professional_id, s.owner_user_id,
             (SELECT COUNT(*) FROM service_professionals sp WHERE sp.service_id = s.id) as link_count
      FROM services s
      WHERE s.professional_id IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM service_professionals sp
          WHERE sp.service_id = s.id AND sp.professional_id = s.professional_id
        )
    `);
    
    console.log(`Found ${result.rows.length} services with professional_id but no matching link:\n`);
    result.rows.forEach(row => {
      console.log(`- Service: ${row.name}`);
      console.log(`  ID: ${row.id}`);
      console.log(`  professional_id: ${row.professional_id}`);
      console.log(`  owner_user_id: ${row.owner_user_id}`);
      console.log(`  Existing links: ${row.link_count}\n`);
    });
    
    // Check if these professional_ids exist
    if (result.rows.length > 0) {
      const professionalIds = result.rows.map(r => r.professional_id);
      const profResult = await client.query(`
        SELECT id, name FROM professionals WHERE id = ANY($1::uuid[])
      `, [professionalIds]);
      
      console.log(`\nProfessionals found: ${profResult.rows.length}`);
      profResult.rows.forEach(p => {
        console.log(`- ${p.name} (${p.id})`);
      });
    }
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await client.end();
  }
}

checkMissingLinks();
