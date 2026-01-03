import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from '../utils/db';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../utils/auth';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Set CORS headers for all requests
  const origin = req.headers.origin || '*';
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Max-Age', '86400'); // 24 hours

  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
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

    const { lat, lng, radius = 5 } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({ error: 'Latitude and longitude are required' });
    }

    const userLat = parseFloat(lat as string);
    const userLng = parseFloat(lng as string);
    const radiusMiles = parseFloat(radius as string);

    // Validate coordinates
    if (isNaN(userLat) || isNaN(userLng)) {
      return res.status(400).json({ error: 'Invalid latitude or longitude' });
    }
    if (isNaN(radiusMiles) || radiusMiles <= 0) {
      return res.status(400).json({ error: 'Invalid radius' });
    }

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

    // Get all upcoming events
    let queryString = `
      SELECT 
        id, title, location, address, lat, lng, start_time, end_time, strip_zone
      FROM events
      WHERE start_time > NOW()
    `;
    const queryParams: any[] = [];
    
    if (skippedEventIds.length > 0) {
      queryString += ` AND id != ALL($1::uuid[])`;
      queryParams.push(skippedEventIds);
    }
    
    queryString += ` ORDER BY start_time ASC LIMIT 100`;
    
    const events = await query(queryString, queryParams.length > 0 ? queryParams : []);

    // Calculate distances and filter by radius
    const nearbyEvents = events
      .map((event) => {
        const distance = calculateDistance(
          userLat,
          userLng,
          parseFloat(event.lat) || 0,
          parseFloat(event.lng) || 0
        );
        return { ...event, distance };
      })
      .filter((event) => event.distance <= radiusMiles)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 10); // Top 10 nearest

    return res.status(200).json({
      events: nearbyEvents.map((event) => ({
        id: event.id,
        title: event.title,
        location: event.location,
        address: event.address,
        lat: parseFloat(event.lat) || null,
        lng: parseFloat(event.lng) || null,
        startTime: event.start_time,
        endTime: event.end_time,
        zone: event.strip_zone,
        distance: Math.round(event.distance * 10) / 10, // Round to 1 decimal
        starred: starredEventIds.includes(event.id),
      })),
      count: nearbyEvents.length,
    });
  } catch (error) {
    console.error('Nearby events error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 3959; // Earth radius in miles
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

