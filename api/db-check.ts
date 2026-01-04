import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from './utils/db';
import { setCorsHeaders } from './utils/cors';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCorsHeaders(req, res);
  
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Check database connection
    const dbUrl = process.env.NEON_DATABASE_URL;
    const hasDbUrl = !!dbUrl;
    const dbUrlPreview = dbUrl ? `${dbUrl.substring(0, 20)}...` : 'NOT SET';

    // Get total events count
    const totalResult = await query<{ count: string }>('SELECT COUNT(*) as count FROM events');
    const total = parseInt(totalResult[0]?.count || '0');

    // Get sample events
    const sampleEvents = await query<{ id: string; title: string; start_time: Date }>(
      'SELECT id, title, start_time FROM events ORDER BY start_time ASC LIMIT 10'
    );

    // Get events by date
    const upcomingCount = await query<{ count: string }>(
      "SELECT COUNT(*) as count FROM events WHERE start_time > NOW()"
    );
    const upcoming = parseInt(upcomingCount[0]?.count || '0');

    return res.status(200).json({
      database: {
        connected: true,
        hasUrl: hasDbUrl,
        urlPreview: dbUrlPreview,
      },
      events: {
        total,
        upcoming,
        past: total - upcoming,
        sample: sampleEvents.map(e => ({
          id: e.id,
          title: e.title,
          startTime: e.start_time,
        })),
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('[db-check] Error:', error);
    return res.status(500).json({
      error: 'Database check failed',
      message: error?.message,
      stack: process.env.NODE_ENV === 'development' ? error?.stack : undefined,
    });
  }
}

