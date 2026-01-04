/**
 * Script to reclassify all events in the database with updated zone logic
 * This updates events that may have been classified before zone rules changed
 * Run with: npx tsx scripts/reclassify-events.ts
 */

import { neon } from '@neondatabase/serverless';
import { readFileSync } from 'fs';
import { join } from 'path';
import { determineStripZone } from '../api/utils/location';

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
    console.error('   Please set NEON_DATABASE_URL or create config/neon.json');
    process.exit(1);
  }
}

const sql = neon(databaseUrl);

async function reclassifyEvents() {
  try {
    console.log('🔄 Starting event reclassification...\n');

    // Get all events
    const events = await sql`
      SELECT id, location, strip_zone
      FROM events
      WHERE location IS NOT NULL
    ` as Array<{ id: string; location: string; strip_zone: string | null }>;

    console.log(`📊 Found ${events.length} events to check\n`);

    let updated = 0;
    let unchanged = 0;

    for (const event of events) {
      const newZone = determineStripZone(event.location);
      const oldZone = event.strip_zone || 'off-strip';

      if (newZone !== oldZone) {
        await sql`
          UPDATE events
          SET strip_zone = ${newZone}, updated_at = NOW()
          WHERE id = ${event.id}
        `;
        console.log(`✅ Updated: "${event.location.substring(0, 50)}"`);
        console.log(`   ${oldZone} → ${newZone}\n`);
        updated++;
      } else {
        unchanged++;
      }
    }

    console.log('\n📈 Summary:');
    console.log(`   Updated: ${updated}`);
    console.log(`   Unchanged: ${unchanged}`);
    console.log(`   Total: ${events.length}\n`);

    // Show zone distribution
    const zoneStats = await sql`
      SELECT strip_zone, COUNT(*) as count
      FROM events
      GROUP BY strip_zone
      ORDER BY count DESC
    ` as Array<{ strip_zone: string | null; count: string }>;

    console.log('📍 Zone Distribution:');
    zoneStats.forEach((row) => {
      console.log(`   ${row.strip_zone || 'null'}: ${row.count}`);
    });

    console.log('\n✅ Reclassification complete!\n');
  } catch (error) {
    console.error('❌ Error reclassifying events:', error);
    process.exit(1);
  }
}

reclassifyEvents();

