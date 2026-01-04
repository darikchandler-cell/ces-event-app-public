/**
 * API endpoint to reclassify all events in the database
 * POST /api/reclassify - Reclassifies all events with updated zone logic
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from './utils/db';
import { determineStripZone } from './utils/location';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Only allow POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    console.log('🔄 Starting event reclassification...');

    // Get all events
    const events = await query<{ id: string; location: string; strip_zone: string | null }>(
      `SELECT id, location, strip_zone FROM events WHERE location IS NOT NULL`
    );

    console.log(`📊 Found ${events.length} events to check`);

    let updated = 0;
    let unchanged = 0;
    const updates: Array<{ location: string; oldZone: string; newZone: string }> = [];

    for (const event of events) {
      const newZone = determineStripZone(event.location);
      const oldZone = event.strip_zone || 'off-strip';

      if (newZone !== oldZone) {
        await query(
          `UPDATE events SET strip_zone = $1, updated_at = NOW() WHERE id = $2`,
          [newZone, event.id]
        );
        updates.push({
          location: event.location.substring(0, 50),
          oldZone,
          newZone,
        });
        updated++;
      } else {
        unchanged++;
      }
    }

    // Get zone distribution
    const zoneStats = await query<{ strip_zone: string | null; count: string }>(
      `SELECT strip_zone, COUNT(*) as count FROM events GROUP BY strip_zone ORDER BY count DESC`
    );

    return res.status(200).json({
      success: true,
      summary: {
        total: events.length,
        updated,
        unchanged,
      },
      updates: updates.slice(0, 20), // Show first 20 updates
      zoneDistribution: zoneStats.map((row) => ({
        zone: row.strip_zone || 'null',
        count: parseInt(row.count),
      })),
    });
  } catch (error: any) {
    console.error('❌ Error reclassifying events:', error);
    return res.status(500).json({
      error: 'Failed to reclassify events',
      details: error.message,
    });
  }
}

