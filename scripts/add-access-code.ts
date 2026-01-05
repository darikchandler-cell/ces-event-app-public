/**
 * Script to add a new access code to the database
 * Usage: npx tsx scripts/add-access-code.ts DAVID202
 */

import { neon } from '@neondatabase/serverless';
import { config } from 'dotenv';
import { join } from 'path';

// Load environment variables from api directory
config({ path: join(__dirname, '../api/.env') });
config({ path: join(__dirname, '../.env') });

const databaseUrl = process.env.NEON_DATABASE_URL;
if (!databaseUrl) {
  console.error('❌ NEON_DATABASE_URL environment variable is not set');
  console.error('   Please set it in api/.env file');
  process.exit(1);
}

const sql = neon(databaseUrl);

async function addAccessCode(code: string) {
  const upperCode = code.toUpperCase().trim();
  
  if (!upperCode || upperCode.length === 0) {
    console.error('❌ Invalid access code');
    process.exit(1);
  }

  try {
    console.log(`🔑 Adding access code: ${upperCode}...`);
    
    const result = await sql`
      INSERT INTO access_codes (code, created_at) 
      VALUES (${upperCode}, NOW())
      ON CONFLICT (code) DO NOTHING
      RETURNING id, code, created_at
    ` as any[];

    if (result && result.length > 0) {
      console.log(`✅ Access code "${upperCode}" added successfully!`);
      console.log(`   ID: ${result[0].id}`);
      console.log(`   Created: ${result[0].created_at}`);
    } else {
      console.log(`ℹ️  Access code "${upperCode}" already exists in database`);
    }
  } catch (error: any) {
    console.error(`❌ Error adding access code: ${error.message}`);
    process.exit(1);
  }
}

// Get code from command line argument
const code = process.argv[2];
if (!code) {
  console.error('❌ Please provide an access code as an argument');
  console.error('   Usage: npx tsx scripts/add-access-code.ts DAVID202');
  process.exit(1);
}

addAccessCode(code);

