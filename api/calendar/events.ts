import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from '../utils/db';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../utils/auth';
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
    // Verify authentication
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, getJwtSecret()) as { userId: string };

    // Get user's skipped events
    const skippedEvents = await query<{ event_id: string }>(
      'SELECT event_id FROM user_skipped_events WHERE user_id = $1',
      [decoded.userId]
    );
    const skippedEventIds = skippedEvents.map((e) => e.event_id);
    console.log(`[events.ts] User ${decoded.userId} has ${skippedEventIds.length} skipped events`);

    // Get user's starred events
    const starredEvents = await query<{ event_id: string }>(
      'SELECT event_id FROM user_starred_events WHERE user_id = $1',
      [decoded.userId]
    );
    const starredEventIds = starredEvents.map((e) => e.event_id);

    // Build query
    const filters: string[] = [];
    const params: any[] = [];
    let paramCount = 1;

    // Filter out skipped events
    // TEMPORARILY DISABLED: User reports seeing only 12 events when there should be 163
    // If skippedEventIds.length > 0, log it but don't filter for now
    if (skippedEventIds.length > 0) {
      console.log(`[events.ts] WARNING: User has ${skippedEventIds.length} skipped events, but filtering is temporarily disabled for debugging`);
      // filters.push(`id != ALL($${paramCount}::uuid[])`);
      // params.push(skippedEventIds);
      // paramCount++;
    }

    // Date filters
    if (req.query.startDate) {
      filters.push(`start_time >= $${paramCount}`);
      params.push(new Date(req.query.startDate as string));
      paramCount++;
    }

    if (req.query.endDate) {
      filters.push(`start_time <= $${paramCount}`);
      params.push(new Date(req.query.endDate as string));
      paramCount++;
    }

    // Zone filter
    if (req.query.zone) {
      filters.push(`strip_zone = $${paramCount}`);
      params.push(req.query.zone);
      paramCount++;
    }

    // Search filter
    if (req.query.search) {
      // #region agent log
      fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'calendar/events.ts:77',message:'Search input check',data:{searchLength:req.query.search?.length,searchType:typeof req.query.search},timestamp:Date.now(),sessionId:'debug-session',runId:'post-fix',hypothesisId:'B'})}).catch(()=>{});
      // #endregion
      const searchStr = String(req.query.search);
      if (searchStr.length > 200) {
        return res.status(400).json({ error: 'Search term must be 200 characters or less' });
      }
      filters.push(`(title ILIKE $${paramCount} OR location ILIKE $${paramCount + 1} OR description ILIKE $${paramCount + 2})`);
      const searchTerm = `%${searchStr}%`;
      params.push(searchTerm, searchTerm, searchTerm);
      paramCount += 3;
    }

    // Pagination support
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 500; // Increased default limit to 500
    const offset = (page - 1) * limit;

    const whereClause = filters.length > 0 ? `WHERE ${filters.join(' AND ')}` : '';
    
    // Get total count for pagination (using same params as main query)
    const countQuery = `SELECT COUNT(*) as total FROM events ${whereClause}`;
    const countResult = await query<{ total: string }>(countQuery, params);
    const total = parseInt(countResult[0]?.total || '0');
    console.log(`[events.ts] Query filters: ${filters.length > 0 ? filters.join(', ') : 'none'}, Total events matching: ${total}`);

    // Add pagination parameters
    const limitParam = paramCount;
    const offsetParam = paramCount + 1;
    const queryParams = [...params, limit, offset];

    const queryString = `
      SELECT 
        id, google_event_id, title, location, address, 
        start_time, end_time, description, strip_zone, lat, lng
      FROM events
      ${whereClause}
      ORDER BY start_time ASC
      LIMIT $${limitParam} OFFSET $${offsetParam}
    `;

    const events = await query(queryString, queryParams);
    console.log(`[events.ts] Returning ${events.length} events (limit: ${limit}, offset: ${offset}, total: ${total})`);

    return res.status(200).json({
      events: events.map((event) => ({
        id: event.id,
        googleEventId: event.google_event_id,
        title: event.title,
        location: event.location,
        address: event.address,
        startTime: event.start_time,
        endTime: event.end_time,
        description: event.description,
        zone: event.strip_zone,
        lat: parseFloat(event.lat) || null,
        lng: parseFloat(event.lng) || null,
        starred: starredEventIds.includes(event.id),
      })),
      count: events.length,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error('Get events error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

