/**
 * Script to check Fontainebleau events in database
 * Run with: cd api && npx tsx ../scripts/check-fontainebleau.ts
 */

import { neon } from '@neondatabase/serverless';
import { readFileSync } from 'fs';
import { join } from 'path';

// Load database URL from config or environment
let databaseUrl = process.env.NEON_DATABASE_URL;

if (!databaseUrl) {
  try {
    // Try to load from config file
    const configPath = join(__dirname, '../config/neon.json');
    const config = JSON.parse(readFileSync(configPath, 'utf-8'));
    databaseUrl = config.connectionString;
  } catch (error) {
    console.error('❌ Error: NEON_DATABASE_URL environment variable not set and config file not found');
    process.exit(1);
  }
}

const sql = neon(databaseUrl);

async function checkFontainebleau() {
  try {
    console.log('🔍 Checking Fontainebleau events...\n');

    // Get all Fontainebleau events
    const events = await sql`
      SELECT id, title, location, strip_zone, lat, lng
      FROM events
      WHERE LOWER(location) LIKE '%fontainebleau%' 
         OR LOWER(location) LIKE '%fountain blue%'
         OR LOWER(location) LIKE '%fountainblue%'
      ORDER BY start_time ASC
    ` as Array<{ id: string; title: string; location: string; strip_zone: string | null; lat: number | null; lng: number | null }>;

    console.log(`📊 Found ${events.length} Fontainebleau events\n`);

    if (events.length === 0) {
      console.log('⚠️  No Fontainebleau events found in database');
      return;
    }

    events.forEach((event, index) => {
      console.log(`${index + 1}. "${event.title}"`);
      console.log(`   Location: ${event.location}`);
      console.log(`   Zone: ${event.strip_zone || 'null'} ${event.strip_zone === 'convention' ? '✅' : '❌'}`);
      console.log(`   Coordinates: ${event.lat}, ${event.lng}`);
      console.log('');
    });

    // Check zone distribution
    const zoneStats = await sql`
      SELECT strip_zone, COUNT(*) as count
      FROM events
      WHERE LOWER(location) LIKE '%fontainebleau%' 
         OR LOWER(location) LIKE '%fountain blue%'
         OR LOWER(location) LIKE '%fountainblue%'
      GROUP BY strip_zone
    ` as Array<{ strip_zone: string | null; count: string }>;

    console.log('📍 Zone Distribution for Fontainebleau:');
    zoneStats.forEach((row) => {
      console.log(`   ${row.strip_zone || 'null'}: ${row.count}`);
    });
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

checkFontainebleau();

