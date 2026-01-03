import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from '../utils/db';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../utils/auth';
import { setCorsHeaders, handleCorsPreflight } from '../utils/cors';

interface EventFilters {
  startDate?: string;
  endDate?: string;
  zone?: string;
  search?: string;
}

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
    if (skippedEventIds.length > 0) {
      filters.push(`id != ALL($${paramCount}::uuid[])`);
      params.push(skippedEventIds);
      paramCount++;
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
      filters.push(`(title ILIKE $${paramCount} OR location ILIKE $${paramCount + 1} OR description ILIKE $${paramCount + 2})`);
      const searchTerm = `%${req.query.search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
      paramCount += 3;
    }

    const whereClause = filters.length > 0 ? `WHERE ${filters.join(' AND ')}` : '';
    const queryString = `
      SELECT 
        id, google_event_id, title, location, address, 
        start_time, end_time, description, strip_zone, lat, lng
      FROM events
      ${whereClause}
      ORDER BY start_time ASC
      LIMIT 100
    `;

    const events = await query(queryString, params);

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
    });
  } catch (error) {
    console.error('Get events error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

