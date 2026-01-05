import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query, checkDatabaseHealth, maskConnectionString } from './utils/db';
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
    const dbUrlPreview = dbUrl ? maskConnectionString(dbUrl) : 'NOT SET';
    
    // Perform health check
    const isHealthy = await checkDatabaseHealth();

    // Get total events count from both tables
    let total = 0;
    let upcoming = 0;
    let sampleEvents: { id: string; title: string; start_time: Date }[] = [];
    
    try {
      const totalResult1 = await query<{ count: string }>('SELECT COUNT(*) as count FROM events');
      const total1 = parseInt(totalResult1[0]?.count || '0');
      const totalResult2 = await query<{ count: string }>('SELECT COUNT(*) as count FROM events_calendar2');
      const total2 = parseInt(totalResult2[0]?.count || '0');
      total = total1 + total2;

      // Get sample events from both tables
      const sampleEvents1 = await query<{ id: string; title: string; start_time: Date }>(
        'SELECT id, title, start_time FROM events ORDER BY start_time ASC LIMIT 10'
      );
      const sampleEvents2 = await query<{ id: string; title: string; start_time: Date }>(
        'SELECT id, title, start_time FROM events_calendar2 ORDER BY start_time ASC LIMIT 10'
      );
      sampleEvents = [...sampleEvents1, ...sampleEvents2]
        .sort((a, b) => a.start_time.getTime() - b.start_time.getTime())
        .slice(0, 10);

      // Get events by date from both tables
      const upcomingCount1 = await query<{ count: string }>(
        "SELECT COUNT(*) as count FROM events WHERE start_time > NOW()"
      );
      const upcoming1 = parseInt(upcomingCount1[0]?.count || '0');
      const upcomingCount2 = await query<{ count: string }>(
        "SELECT COUNT(*) as count FROM events_calendar2 WHERE start_time > NOW()"
      );
      const upcoming2 = parseInt(upcomingCount2[0]?.count || '0');
      upcoming = upcoming1 + upcoming2;
    } catch (error: any) {
      // Fallback to single table if events_calendar2 doesn't exist
      if (error?.message?.includes('does not exist') || error?.code === '42P01') {
        const totalResult = await query<{ count: string }>('SELECT COUNT(*) as count FROM events');
        total = parseInt(totalResult[0]?.count || '0');
        sampleEvents = await query<{ id: string; title: string; start_time: Date }>(
          'SELECT id, title, start_time FROM events ORDER BY start_time ASC LIMIT 10'
        );
        const upcomingCount = await query<{ count: string }>(
          "SELECT COUNT(*) as count FROM events WHERE start_time > NOW()"
        );
        upcoming = parseInt(upcomingCount[0]?.count || '0');
      } else {
        throw error;
      }
    }

    return res.status(200).json({
      database: {
        connected: isHealthy,
        healthy: isHealthy,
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

