/**
 * Script to trigger calendar sync and verify all events are synced
 * Run with: cd api && npx tsx ../scripts/trigger-sync-and-verify.ts
 */

import { neon } from '@neondatabase/serverless';
import { readFileSync } from 'fs';
import { join } from 'path';

// Load database URL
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

async function triggerSyncAndVerify() {
  try {
    console.log('🔄 Triggering Calendar Sync...\n');
    console.log('📝 Note: This script checks the database after sync.\n');
    console.log('   To actually trigger sync, use one of these methods:\n');
    console.log('   1. Production API (via cron or manual):');
    console.log('      curl -X GET "https://ces-event-app-makersdarik.vercel.app/api/calendar/sync" \\');
    console.log('        -H "x-vercel-cron: 1"\n');
    console.log('   2. Or wait for automatic sync (runs every 15 minutes)\n');
    console.log('   3. Or use the mobile app to trigger sync\n');
    
    // Check current database state
    console.log('📊 Checking current database state...\n');
    
    const totalResult = await sql('SELECT COUNT(*) as total FROM events') as { total: string }[];
    const total = parseInt(totalResult[0]?.total || '0');
    
    const futureResult = await sql(`
      SELECT COUNT(*) as count 
      FROM events 
      WHERE start_time >= NOW()
    `) as { count: string }[];
    const futureCount = parseInt(futureResult[0]?.count || '0');
    
    console.log(`   Total events in database: ${total}`);
    console.log(`   Future events (start_time >= NOW()): ${futureCount}\n`);
    
    // Check events by date range
    const dateRanges = await sql(`
      SELECT 
        CASE
          WHEN start_time < NOW() THEN 'past'
          WHEN start_time >= NOW() AND start_time < NOW() + INTERVAL '7 days' THEN 'next_7_days'
          WHEN start_time >= NOW() + INTERVAL '7 days' AND start_time < NOW() + INTERVAL '30 days' THEN 'next_30_days'
          WHEN start_time >= NOW() + INTERVAL '30 days' AND start_time < NOW() + INTERVAL '180 days' THEN 'next_180_days'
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
          WHEN 'next_180_days' THEN 4
          WHEN 'future' THEN 5
        END
    `) as { date_range: string; count: string }[];
    
    console.log('📅 Events by Date Range:');
    dateRanges.forEach((row) => {
      console.log(`   ${row.date_range}: ${row.count}`);
    });
    console.log('');
    
    // Show recent events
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
    
    // Check last sync time
    const syncInfo = await sql(`
      SELECT 
        MIN(updated_at) as oldest_update,
        MAX(updated_at) as newest_update
      FROM events
    `) as { oldest_update: Date; newest_update: Date }[];
    
    if (syncInfo[0]) {
      console.log('🔄 Last Sync Info:');
      console.log(`   Oldest update: ${new Date(syncInfo[0].oldest_update).toLocaleString()}`);
      console.log(`   Newest update: ${new Date(syncInfo[0].newest_update).toLocaleString()}`);
    }
    
    console.log('\n✅ Database check complete!\n');
    console.log('💡 To sync all 163 events:');
    console.log('   1. Wait for automatic sync (every 15 minutes)');
    console.log('   2. Or trigger manually via the mobile app');
    console.log('   3. Or call the sync endpoint directly\n');
    
    if (total < 163) {
      console.log(`⚠️  Warning: Only ${total} events in database, expected 163.`);
      console.log('   A sync may be needed to fetch all events.\n');
    } else if (total >= 163) {
      console.log(`✅ Great! Database has ${total} events (expected 163).`);
      console.log('   All events should be visible in the app.\n');
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

triggerSyncAndVerify();

