import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from '../utils/db';
import { setCorsHeaders, handleCorsPreflight } from '../utils/cors';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Set CORS headers for all requests
  setCorsHeaders(req, res);

  // Handle CORS preflight
  if (handleCorsPreflight(req, res)) {
    return;
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Get total count
    const totalResult = await query<{ total: string }>(
      'SELECT COUNT(*)::text as total FROM events'
    );
    const total = parseInt(totalResult[0]?.total || '0', 10);

    // Get count by zone
    const zoneResult = await query<{ strip_zone: string; count: string }>(
      `SELECT 
        COALESCE(strip_zone, 'unknown') as strip_zone,
        COUNT(*) as count
       FROM events
       GROUP BY strip_zone
       ORDER BY count DESC`
    );

    // Get count by date ranges
    const dateRanges = await query<{ date_range: string; count: string }>(
      `SELECT date_range, count
       FROM (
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
         GROUP BY 
           CASE
             WHEN start_time < NOW() THEN 'past'
             WHEN start_time >= NOW() AND start_time < NOW() + INTERVAL '7 days' THEN 'next_7_days'
             WHEN start_time >= NOW() + INTERVAL '7 days' AND start_time < NOW() + INTERVAL '30 days' THEN 'next_30_days'
             WHEN start_time >= NOW() + INTERVAL '30 days' AND start_time < NOW() + INTERVAL '90 days' THEN 'next_90_days'
             ELSE 'future'
           END
       ) as ranges
       ORDER BY 
         CASE date_range
           WHEN 'past' THEN 1
           WHEN 'next_7_days' THEN 2
           WHEN 'next_30_days' THEN 3
           WHEN 'next_90_days' THEN 4
           WHEN 'future' THEN 5
         END`
    );

    // Get recent events (next 5)
    const recentEvents = await query<{ title: string; start_time: Date; location: string }>(
      `SELECT title, start_time, location
       FROM events
       WHERE start_time >= NOW()
       ORDER BY start_time ASC
       LIMIT 5`
    );

    // Check for events with missing data
    const missingLocation = await query<{ count: string }>(
      "SELECT COUNT(*) as count FROM events WHERE location IS NULL OR location = ''"
    );
    const missingCoords = await query<{ count: string }>(
      'SELECT COUNT(*) as count FROM events WHERE lat IS NULL OR lng IS NULL'
    );

    // Check last sync time (only if events exist)
    let syncInfo = null;
    if (total > 0) {
      const syncResult = await query<{ oldest_update: Date; newest_update: Date }>(
        `SELECT 
          MIN(updated_at) as oldest_update,
          MAX(updated_at) as newest_update
         FROM events`
      );
      syncInfo = syncResult[0] ? {
        oldestUpdate: syncResult[0].oldest_update,
        newestUpdate: syncResult[0].newest_update,
      } : null;
    }

    return res.status(200).json({
      total,
      byZone: zoneResult.map((row) => ({
        zone: row.strip_zone || 'unknown',
        count: parseInt(row.count),
      })),
      byDateRange: dateRanges.map((row) => ({
        range: row.date_range,
        count: parseInt(row.count),
      })),
      recentEvents: recentEvents.map((event) => ({
        title: event.title,
        location: event.location || 'No location',
        startTime: event.start_time,
      })),
      missingData: {
        location: parseInt(missingLocation[0]?.count || '0'),
        coordinates: parseInt(missingCoords[0]?.count || '0'),
      },
      lastSync: syncInfo,
    });
  } catch (error) {
    console.error('Get stats error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

