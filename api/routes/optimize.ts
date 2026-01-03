import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query, queryOne } from '../utils/db';
import jwt from 'jsonwebtoken';
import { Client } from '@googlemaps/google-maps-services-js';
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

  if (req.method !== 'POST') {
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

    const { eventIds, currentLocation } = req.body;

    if (!eventIds || !Array.isArray(eventIds) || eventIds.length === 0) {
      return res.status(400).json({ error: 'Event IDs array is required' });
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

    // Filter out skipped events
    const validEventIds = eventIds.filter((id: string) => !skippedEventIds.includes(id));

    if (validEventIds.length === 0) {
      return res.status(400).json({ error: 'No valid events to optimize' });
    }

    // Get events from database
    const events = await query(
      `SELECT id, title, location, lat, lng, start_time 
       FROM events 
       WHERE id = ANY($1::uuid[])`,
      [validEventIds]
    );

    if (events.length === 0) {
      return res.status(404).json({ error: 'Events not found' });
    }

    // Optimize route using nearest neighbor algorithm with traffic
    const optimizedRoute = await optimizeRoute(events, currentLocation);

    // Save route to database
    const routeId = await saveRoute(decoded.userId, validEventIds, optimizedRoute);

    // Add starred status to events in response
    const eventsWithStarred = optimizedRoute.events.map((event: any) => ({
      ...event,
      starred: starredEventIds.includes(event.id),
    }));

    return res.status(200).json({
      routeId,
      optimizedOrder: optimizedRoute.order,
      totalTime: optimizedRoute.totalTime,
      totalDistance: optimizedRoute.totalDistance,
      efficiencySavings: optimizedRoute.efficiencySavings,
      events: eventsWithStarred,
    });
  } catch (error) {
    console.error('Route optimization error:', error);
    return res.status(500).json({ error: 'Failed to optimize route' });
  }
}

async function optimizeRoute(events: any[], currentLocation?: { lat: number; lng: number }) {
  const client = new Client({});
  const apiKey = process.env.GOOGLE_MAPS_API_KEY || '';

  // Validate events array
  if (!events || events.length === 0) {
    throw new Error('No events provided for optimization');
  }

  // Validate event coordinates
  const validEvents = events.filter((e: any) => 
    e && e.lat && e.lng && !isNaN(parseFloat(e.lat)) && !isNaN(parseFloat(e.lng))
  );

  if (validEvents.length === 0) {
    throw new Error('No events with valid coordinates');
  }

  // Simple nearest neighbor algorithm
  // Start from current location or first event
  const firstEvent = validEvents[0];
  const startPoint = currentLocation || { 
    lat: parseFloat(firstEvent.lat), 
    lng: parseFloat(firstEvent.lng) 
  };
  const remaining = [...validEvents];
  const order: string[] = [];
  let totalTime = 0;
  let totalDistance = 0;

  let current = startPoint;

  while (remaining.length > 0) {
    // Find nearest event
    // Validate first event before using it
    if (!remaining[0] || !remaining[0].lat || !remaining[0].lng) {
      remaining.shift(); // Remove invalid event
      continue;
    }
    
    let nearest = remaining[0];
    const firstLat = parseFloat(remaining[0].lat);
    const firstLng = parseFloat(remaining[0].lng);
    
    if (isNaN(firstLat) || isNaN(firstLng)) {
      remaining.shift(); // Remove invalid event
      continue;
    }
    
    let nearestDistance = calculateDistance(
      current.lat,
      current.lng,
      firstLat,
      firstLng
    );
    let nearestIndex = 0;

    for (let i = 1; i < remaining.length; i++) {
      const event = remaining[i];
      if (!event || !event.lat || !event.lng) continue;
      
      const lat = parseFloat(event.lat);
      const lng = parseFloat(event.lng);
      
      if (isNaN(lat) || isNaN(lng)) continue;
      
      const distance = calculateDistance(current.lat, current.lng, lat, lng);
      if (distance < nearestDistance) {
        nearest = event;
        nearestDistance = distance;
        nearestIndex = i;
      }
    }

    // Get travel time from Google Maps (if API key available)
    let travelTime = nearestDistance * 2; // Default: 2 minutes per mile
    if (apiKey && remaining.length > 0) {
      try {
        const response = await client.directions({
          params: {
            origin: `${current.lat},${current.lng}`,
            destination: `${nearest.lat},${nearest.lng}`,
            key: apiKey,
            mode: 'driving' as any,
            traffic_model: 'best_guess' as any,
            departure_time: 'now',
          },
        });

        if (response.data.routes && response.data.routes.length > 0) {
          const route = response.data.routes[0];
          if (route.legs && route.legs.length > 0) {
            travelTime = route.legs[0].duration_in_traffic?.value || route.legs[0].duration.value || travelTime;
            totalDistance += route.legs[0].distance.value || 0;
          }
        }
      } catch (error) {
        console.error('Google Maps API error:', error);
        totalDistance += nearestDistance * 1609.34; // Convert miles to meters
      }
    } else {
      totalDistance += nearestDistance * 1609.34;
    }

    if (nearest && nearest.id) {
      order.push(nearest.id);
      totalTime += travelTime;
      const nearestLat = parseFloat(nearest.lat);
      const nearestLng = parseFloat(nearest.lng);
      if (!isNaN(nearestLat) && !isNaN(nearestLng)) {
        current = { lat: nearestLat, lng: nearestLng };
      }
      remaining.splice(nearestIndex, 1);
    } else {
      break; // No valid nearest event found
    }
  }

  // Validate that we have at least one event in the order
  if (order.length === 0) {
    throw new Error('No valid events could be optimized');
  }

  // Calculate efficiency savings (vs chronological order)
  const chronologicalTime = calculateChronologicalTime(validEvents);
  const efficiencySavings = Math.max(0, chronologicalTime - totalTime);

  // Map order IDs to events (should all exist since order is built from validEvents)
  const orderedEvents = order
    .map((id) => validEvents.find((e) => e.id === id))
    .filter((e): e is NonNullable<typeof e> => e !== undefined);

  return {
    order,
    totalTime: Math.round(totalTime / 60), // Convert to minutes
    totalDistance: Math.round(totalDistance / 1609.34), // Convert to miles
    efficiencySavings: Math.round(efficiencySavings / 60),
    events: orderedEvents,
  };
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

function calculateChronologicalTime(events: any[]): number {
  // Simple estimate: 2 minutes per mile between events
  let time = 0;
  for (let i = 1; i < events.length; i++) {
    const prevEvent = events[i - 1];
    const currEvent = events[i];
    
    // Validate events have coordinates
    if (!prevEvent || !currEvent || !prevEvent.lat || !prevEvent.lng || !currEvent.lat || !currEvent.lng) {
      continue;
    }
    
    const prevLat = parseFloat(prevEvent.lat);
    const prevLng = parseFloat(prevEvent.lng);
    const currLat = parseFloat(currEvent.lat);
    const currLng = parseFloat(currEvent.lng);
    
    if (isNaN(prevLat) || isNaN(prevLng) || isNaN(currLat) || isNaN(currLng)) {
      continue;
    }
    
    const distance = calculateDistance(prevLat, prevLng, currLat, currLng);
    time += distance * 2;
  }
  return time;
}

async function saveRoute(userId: string, eventIds: string[], optimizedRoute: any): Promise<string> {
  // Deactivate existing routes
  await query('UPDATE user_routes SET is_active = false WHERE user_id = $1', [userId]);

  // Create new route
  const result = await queryOne<{ id: string }>(
    `INSERT INTO user_routes (user_id, event_ids, optimized_order, is_active)
     VALUES ($1, $2, $3, true)
     RETURNING id`,
    [userId, eventIds, optimizedRoute.order]
  );

  return result?.id || '';
}

