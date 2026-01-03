import { neon } from '@neondatabase/serverless';
import * as fs from 'fs';
import * as path from 'path';

// Load database URL
let databaseUrl = process.env.NEON_DATABASE_URL;
if (!databaseUrl) {
  const neonConfigPath = path.join(__dirname, '../config/neon.json');
  if (fs.existsSync(neonConfigPath)) {
    const config = JSON.parse(fs.readFileSync(neonConfigPath, 'utf-8'));
    databaseUrl = config.url;
  }
}

if (!databaseUrl) {
  console.error('NEON_DATABASE_URL environment variable is not set');
  process.exit(1);
}

const sql = neon(databaseUrl);

async function checkSkippedEvents() {
  try {
    // Get total events
    const totalEvents = await sql`SELECT COUNT(*) as total FROM events`;
    console.log(`Total events in database: ${totalEvents[0]?.total || 0}`);

    // Get all users and their skipped events
    const usersWithSkipped = await sql`
      SELECT 
        u.id,
        u.email,
        COUNT(use.event_id) as skipped_count
      FROM users u
      LEFT JOIN user_skipped_events use ON u.id = use.user_id
      GROUP BY u.id, u.email
      HAVING COUNT(use.event_id) > 0
      ORDER BY skipped_count DESC
    `;

    console.log('\nUsers with skipped events:');
    for (const user of usersWithSkipped) {
      console.log(`  User ${user.email} (${user.id}): ${user.skipped_count} skipped events`);
    }

    // Get events that are not skipped by any user
    const notSkipped = await sql`
      SELECT COUNT(*) as count
      FROM events e
      WHERE NOT EXISTS (
        SELECT 1 FROM user_skipped_events use WHERE use.event_id = e.id
      )
    `;
    console.log(`\nEvents not skipped by any user: ${notSkipped[0]?.count || 0}`);

  } catch (error) {
    console.error('Error:', error);
  }
}

checkSkippedEvents();
