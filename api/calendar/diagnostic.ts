import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from '../utils/db';
import { setCorsHeaders, handleCorsPreflight } from '../utils/cors';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Set CORS headers
  setCorsHeaders(req, res);

  // Handle CORS preflight
  if (handleCorsPreflight(req, res)) {
    return;
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Get total events count
    const totalResult = await query<{ count: string }>('SELECT COUNT(*) as count FROM events');
    const total = parseInt(totalResult[0]?.count || '0');

    // Get events by date range
    const dateRanges = await query<{ date_range: string; count: string }>(`
      SELECT 
        CASE
          WHEN start_time < NOW() THEN 'past'
          WHEN start_time >= NOW() AND start_time < NOW() + INTERVAL '7 days' THEN 'next_7_days'
          WHEN start_time >= NOW() + INTERVAL '7 days' AND start_time < NOW() + INTERVAL '30 days' THEN 'next_30_days'
          WHEN start_time >= NOW() + INTERVAL '30 days' AND start_time < NOW() + INTERVAL '90 days' THEN 'next_90_days'
          WHEN start_time >= NOW() + INTERVAL '90 days' AND start_time < NOW() + INTERVAL '180 days' THEN 'next_180_days'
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
          WHEN 'next_180_days' THEN 5
          WHEN 'future' THEN 6
        END
    `);

    // Get recent sync info (from updated_at)
    const recentEvents = await query<{ count: string; min_updated: Date; max_updated: Date }>(`
      SELECT 
        COUNT(*) as count,
        MIN(updated_at) as min_updated,
        MAX(updated_at) as max_updated
      FROM events
    `);

    // Get sample of event titles
    const sampleEvents = await query<{ title: string; start_time: Date; google_event_id: string }>(`
      SELECT title, start_time, google_event_id
      FROM events
      ORDER BY start_time ASC
      LIMIT 20
    `);

    return res.status(200).json({
      totalEvents: total,
      dateRanges: dateRanges.map(r => ({
        range: r.date_range,
        count: parseInt(r.count || '0')
      })),
      syncInfo: {
        total: parseInt(recentEvents[0]?.count || '0'),
        oldestUpdate: recentEvents[0]?.min_updated,
        newestUpdate: recentEvents[0]?.max_updated,
      },
      sampleEvents: sampleEvents.map(e => ({
        title: e.title,
        startTime: e.start_time,
        googleEventId: e.google_event_id
      })),
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Diagnostic error:', error);
    return res.status(500).json({ 
      error: 'Failed to get diagnostic info',
      details: error?.message 
    });
  }
}

