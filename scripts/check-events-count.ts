/**
 * Script to check event count in database
 * Run with: cd api && npx tsx ../scripts/check-events-count.ts
 * Or: NEON_DATABASE_URL="your-connection-string" npx tsx scripts/check-events-count.ts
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
    console.error('❌ Could not find NEON_DATABASE_URL');
    console.error('   Set it as environment variable or ensure config/neon.json exists');
    process.exit(1);
  }
}

const sql = neon(databaseUrl);

interface EventCount {
  total: string;
  by_zone: { strip_zone: string; count: string }[];
  by_date_range: { date_range: string; count: string }[];
  recent_events: { title: string; start_time: Date; location: string }[];
}

async function checkEventsCount() {
  try {
    console.log('🔍 Checking database event count...\n');

    // Get total count
    const totalResult = await sql('SELECT COUNT(*) as total FROM events') as { total: string }[];
    const total = parseInt(totalResult[0]?.total || '0');

    console.log(`📊 Total Events: ${total}\n`);

    if (total === 0) {
      console.log('⚠️  WARNING: No events found in database!');
      console.log('   This could mean:');
      console.log('   1. Calendar sync has not run yet');
      console.log('   2. Calendar sync is failing');
      console.log('   3. Google Calendar has no events');
      console.log('\n   Run calendar sync to populate events.\n');
      return;
    }

    // Get count by zone
    const zoneResult = await sql(`
      SELECT 
        COALESCE(strip_zone, 'unknown') as strip_zone,
        COUNT(*) as count
      FROM events
      GROUP BY strip_zone
      ORDER BY count DESC
    `) as { strip_zone: string; count: string }[];

    console.log('📍 Events by Zone:');
    zoneResult.forEach((row) => {
      console.log(`   ${row.strip_zone || 'unknown'}: ${row.count}`);
    });
    console.log('');

    // Get count by date ranges
    const dateRanges = await sql(`
      SELECT 
        CASE
          WHEN start_time < NOW() THEN 'past'
          WHEN start_time >= NOW() AND start_time < NOW() + INTERVAL '7 days' THEN 'next_7_days'
          WHEN start_time >= NOW() + INTERVAL '7 days' AND start_time < NOW() + INTERVAL '30 days' THEN 'next_30_days'
          WHEN start_time >= NOW() + INTERVAL '30 days' AND start_time < NOW() + INTERVAL '90 days' THEN 'next_90_days'
          ELSE 'future'
        END as date_range,
        COUNT(*) as count
      FROM events
      GROUP BY date_range
      ORDER BY 
        CASE date_range
          WHEN 'past' THEN 1
          WHEN 'next_7_days' THEN 2
          WHEN 'next_30_days' THEN 3
          WHEN 'next_90_days' THEN 4
          WHEN 'future' THEN 5
        END
    `) as { date_range: string; count: string }[];

    console.log('📅 Events by Date Range:');
    dateRanges.forEach((row) => {
      console.log(`   ${row.date_range}: ${row.count}`);
    });
    console.log('');

    // Get recent events (next 10)
    const recentEvents = await sql(`
      SELECT title, start_time, location
      FROM events
      WHERE start_time >= NOW()
      ORDER BY start_time ASC
      LIMIT 10
    `) as { title: string; start_time: Date; location: string }[];

    console.log('📋 Next 10 Upcoming Events:');
    recentEvents.forEach((event, index) => {
      const date = new Date(event.start_time).toLocaleString();
      console.log(`   ${index + 1}. ${event.title}`);
      console.log(`      📍 ${event.location || 'No location'}`);
      console.log(`      🕐 ${date}`);
      console.log('');
    });

    // Check for events with missing data
    const missingLocation = await sql("SELECT COUNT(*) as count FROM events WHERE location IS NULL OR location = ''") as { count: string }[];
    const missingCoords = await sql('SELECT COUNT(*) as count FROM events WHERE lat IS NULL OR lng IS NULL') as { count: string }[];

    if (parseInt(missingLocation[0]?.count || '0') > 0) {
      console.log(`⚠️  ${missingLocation[0]?.count} events missing location data`);
    }
    if (parseInt(missingCoords[0]?.count || '0') > 0) {
      console.log(`⚠️  ${missingCoords[0]?.count} events missing coordinates`);
    }

    // Check last sync time (oldest and newest updated_at)
    const syncInfo = await sql(`
      SELECT 
        MIN(updated_at) as oldest_update,
        MAX(updated_at) as newest_update
      FROM events
    `) as { oldest_update: Date; newest_update: Date }[];

    if (syncInfo[0]) {
      console.log('\n🔄 Last Sync Info:');
      console.log(`   Oldest update: ${new Date(syncInfo[0].oldest_update).toLocaleString()}`);
      console.log(`   Newest update: ${new Date(syncInfo[0].newest_update).toLocaleString()}`);
    }

    console.log('\n✅ Event count check complete!\n');
  } catch (error) {
    console.error('❌ Error checking event count:', error);
    if (error instanceof Error) {
      console.error('   Message:', error.message);
      if (error.message.includes('NEON_DATABASE_URL')) {
        console.error('\n   Make sure NEON_DATABASE_URL is set in your environment.');
        console.error('   You can set it in api/.env or as an environment variable.');
      }
    }
    process.exit(1);
  }
}

checkEventsCount();
