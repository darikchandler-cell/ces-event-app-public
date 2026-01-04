/**
 * Quick script to check database event count
 */
import { neon } from '@neondatabase/serverless';
import { readFileSync } from 'fs';
import { join } from 'path';

let databaseUrl = process.env.NEON_DATABASE_URL;
if (!databaseUrl) {
  try {
    const configPath = join(__dirname, '../config/neon.json');
    const config = JSON.parse(readFileSync(configPath, 'utf-8'));
    databaseUrl = config.connectionString;
  } catch (error) {
    console.error('❌ Could not find NEON_DATABASE_URL');
    process.exit(1);
  }
}

const sql = neon(databaseUrl);

async function checkDb() {
  try {
    const result = await sql('SELECT COUNT(*) as count FROM events') as { count: string }[];
    const count = parseInt(result[0]?.count || '0');
    console.log(`Total events in database: ${count}`);
    
    // Also check a sample of events
    const sample = await sql('SELECT id, title, start_time FROM events ORDER BY start_time ASC LIMIT 20') as any[];
    console.log(`\nFirst 20 events:`);
    sample.forEach((e, i) => {
      console.log(`  ${i + 1}. ${e.title} - ${e.start_time}`);
    });
  } catch (error: any) {
    console.error('Error:', error.message);
  }
}

checkDb();

