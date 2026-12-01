#!/usr/bin/env node

import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Client } = pg;
const databaseUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;

async function cleanOrphanedProfessionalIds() {
  const client = new Client({
    connectionString: databaseUrl,
    ssl: { rejectUnauthorized: false }
  });
  
  try {
    await client.connect();
    console.log('🧹 Cleaning orphaned professional_id references...\n');
    
    // Set professional_id to NULL for services where the professional doesn't exist
    const result = await client.query(`
      UPDATE services
      SET professional_id = NULL
      WHERE professional_id IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM professionals p
          WHERE p.id = services.professional_id
        )
      RETURNING id, name, professional_id
    `);
    
    console.log(`✅ Cleaned ${result.rows.length} services with invalid professional_id\n`);
    
    if (result.rows.length > 0) {
      result.rows.forEach(row => {
        console.log(`- ${row.name} (${row.id})`);
      });
    }
    
    console.log('\n✅ Cleanup complete!');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await client.end();
  }
}

cleanOrphanedProfessionalIds();
