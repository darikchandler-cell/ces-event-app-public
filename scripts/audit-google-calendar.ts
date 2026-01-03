/**
 * Script to audit Google Calendar and compare with database
 * Run with: cd api && npx tsx ../scripts/audit-google-calendar.ts
 */

import { google } from 'googleapis';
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

// Load service account
let serviceAccount: { client_email?: string; private_key?: string } = {};
try {
  const serviceAccountPath = join(__dirname, '../config/secrets/ces-calendar-service-account.json');
  serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf-8'));
} catch (error) {
  console.error('❌ Could not load service account from config/secrets/ces-calendar-service-account.json');
  console.error('   Make sure the service account file exists');
  process.exit(1);
}

const calendarId = 'g30dkrgn6pdfrfusp1vk2827ng@group.calendar.google.com';

async function auditCalendar() {
  try {
    console.log('🔍 Auditing Google Calendar...\n');
    console.log(`📅 Calendar ID: ${calendarId}\n`);

    // Authenticate with Google
    const auth = new google.auth.JWT(
      serviceAccount.client_email,
      undefined,
      serviceAccount.private_key,
      ['https://www.googleapis.com/auth/calendar.readonly']
    );

    const calendar = google.calendar({ version: 'v3', auth });

    // Fetch events from Google Calendar with pagination (matching sync.ts logic)
    const now = new Date();
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 180); // Match sync.ts 180-day window

    console.log(`📆 Fetching events from ${now.toISOString()} to ${futureDate.toISOString()}\n`);

    // Fetch all events with pagination support (matching sync.ts)
    let allEvents: any[] = [];
    let pageToken: string | undefined = undefined;
    let pageCount = 0;
    const maxPages = 100;

    try {
      do {
        pageCount++;
        if (pageCount > maxPages) {
          console.error(`⚠️  Reached maximum page limit (${maxPages}), stopping pagination`);
          break;
        }

        const requestParams: any = {
          calendarId: calendarId.trim(),
          timeMin: now.toISOString(),
          timeMax: futureDate.toISOString(),
          singleEvents: true,
          orderBy: 'startTime',
          maxResults: 2500,
          showDeleted: false,
        };

        if (pageToken) {
          requestParams.pageToken = pageToken;
        }

        const response = await calendar.events.list(requestParams);
        
        const events = response.data.items || [];
        allEvents = allEvents.concat(events);
        pageToken = response.data.nextPageToken;

        console.log(`   Page ${pageCount}: fetched ${events.length} events, total so far: ${allEvents.length}`);

        if (!pageToken) {
          break;
        }
      } while (pageToken);

      console.log(`✅ Found ${allEvents.length} total events in Google Calendar (across ${pageCount} page(s))\n`);
    } catch (error: any) {
      console.error('❌ Error fetching from Google Calendar:', error.message);
      if (error.code === 404) {
        console.error('   Calendar not found. Check calendar ID and permissions.');
      }
      process.exit(1);
    }

    const googleEvents = allEvents;

    // Get ALL events from database (not just future ones, to see total count)
    const dbEvents = await sql(`
      SELECT google_event_id, title, start_time, updated_at
      FROM events
      ORDER BY start_time ASC
    `) as { google_event_id: string; title: string; start_time: Date; updated_at: Date }[];
    
    // Also get count of future events
    const futureDbEvents = await sql(`
      SELECT COUNT(*) as count
      FROM events
      WHERE start_time >= NOW()
    `) as { count: string }[];

    const futureCount = parseInt(futureDbEvents[0]?.count || '0');
    console.log(`📊 Found ${dbEvents.length} total events in database (${futureCount} future events)\n`);

    // Compare
    const googleEventIds = new Set(googleEvents.map(e => e.id).filter(Boolean));
    const dbEventIds = new Set(dbEvents.map(e => e.google_event_id));

    console.log('📈 Comparison:');
    console.log(`   Google Calendar: ${googleEventIds.size} unique events`);
    console.log(`   Database: ${dbEventIds.size} unique events`);
    console.log(`   Missing from DB: ${googleEventIds.size - dbEventIds.size}\n`);

    // Find missing events
    const missingFromDb = Array.from(googleEventIds).filter(id => !dbEventIds.has(id));
    if (missingFromDb.length > 0) {
      console.log(`⚠️  ${missingFromDb.length} events in Google Calendar but NOT in database:`);
      missingFromDb.slice(0, 10).forEach((id, i) => {
        const event = googleEvents.find(e => e.id === id);
        console.log(`   ${i + 1}. ${event?.summary || 'Untitled'} (${id})`);
      });
      if (missingFromDb.length > 10) {
        console.log(`   ... and ${missingFromDb.length - 10} more`);
      }
      console.log('');
    }

    // Find extra events in DB
    const extraInDb = Array.from(dbEventIds).filter(id => !googleEventIds.has(id));
    if (extraInDb.length > 0) {
      console.log(`⚠️  ${extraInDb.length} events in database but NOT in Google Calendar:`);
      extraInDb.slice(0, 10).forEach((id, i) => {
        const event = dbEvents.find(e => e.google_event_id === id);
        console.log(`   ${i + 1}. ${event?.title || 'Untitled'} (${id})`);
      });
      if (extraInDb.length > 10) {
        console.log(`   ... and ${extraInDb.length - 10} more`);
      }
      console.log('');
    }

    // Show date distribution
    console.log('📅 Google Calendar Events by Date Range:');
    const dateRanges = {
      'next_7_days': 0,
      'next_30_days': 0,
      'next_90_days': 0,
      'future': 0,
    };

    googleEvents.forEach(event => {
      if (!event.start?.dateTime && !event.start?.date) return;
      const startTime = new Date(event.start.dateTime || event.start.date);
      const daysFromNow = (startTime.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
      
      if (daysFromNow <= 7) dateRanges.next_7_days++;
      else if (daysFromNow <= 30) dateRanges.next_30_days++;
      else if (daysFromNow <= 90) dateRanges.next_90_days++;
      else dateRanges.future++;
    });

    Object.entries(dateRanges).forEach(([range, count]) => {
      console.log(`   ${range}: ${count} events`);
    });
    console.log('');

    // Show recent events
    console.log('📋 Next 10 Upcoming Events in Google Calendar:');
    googleEvents
      .filter(e => e.start?.dateTime || e.start?.date)
      .sort((a, b) => {
        const aTime = new Date(a.start?.dateTime || a.start?.date || 0);
        const bTime = new Date(b.start?.dateTime || b.start?.date || 0);
        return aTime.getTime() - bTime.getTime();
      })
      .slice(0, 10)
      .forEach((event, i) => {
        const startTime = new Date(event.start?.dateTime || event.start?.date || 0);
        console.log(`   ${i + 1}. ${event.summary || 'Untitled'}`);
        console.log(`      📍 ${event.location || 'No location'}`);
        console.log(`      🕐 ${startTime.toLocaleString()}`);
        console.log('');
      });

    console.log('✅ Audit complete!\n');
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

auditCalendar();

