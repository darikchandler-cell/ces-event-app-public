import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query, queryOne } from '../utils/db';
import jwt from 'jsonwebtoken';
import { Client } from '@googlemaps/google-maps-services-js';
import { getJwtSecret } from '../utils/auth';
import { handleError } from '../utils/error-handler';
import { setCorsHeaders, handleCorsPreflight } from '../utils/cors';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Set CORS headers for all requests
  setCorsHeaders(req, res);

  // Handle CORS preflight
  if (handleCorsPreflight(req, res)) {
    return;
  }

  // Extract action from URL path or query parameter
  // Vercel dynamic routes: /api/routes/optimize -> req.query.action should be 'optimize'
  // Multiple fallback methods to ensure it works in all environments
  let action = '';
  
  // Method 1: Try req.query.action (Vercel production default)
  if (req.query.action) {
    action = String(req.query.action);
    console.log(`[routes/[action].ts] Action from req.query.action: ${action}`);
  }
  
  // Method 2: Extract from req.url if available
  if (!action && req.url) {
    const urlParts = req.url.split('?')[0].split('/').filter(Boolean);
    const routesIndex = urlParts.indexOf('routes');
    if (routesIndex >= 0 && urlParts[routesIndex + 1]) {
      action = urlParts[routesIndex + 1];
      console.log(`[routes/[action].ts] Action from req.url: ${action} (URL: ${req.url})`);
    }
  }
  
  // Method 3: Try to extract from request path in headers
  if (!action && req.headers['x-vercel-path']) {
    const path = String(req.headers['x-vercel-path']);
    const urlParts = path.split('?')[0].split('/').filter(Boolean);
    const routesIndex = urlParts.indexOf('routes');
    if (routesIndex >= 0 && urlParts[routesIndex + 1]) {
      action = urlParts[routesIndex + 1];
      console.log(`[routes/[action].ts] Action from x-vercel-path header: ${action}`);
    }
  }
  
  // Log final action value for debugging
  if (!action) {
    console.warn(`[routes/[action].ts] ⚠️ Could not extract action. req.url: ${req.url}, req.query:`, req.query);
  } else {
    console.log(`[routes/[action].ts] ✅ Final action: ${action}`);
  }

  try {
    switch (action) {
      case 'optimize':
        return await handleOptimize(req, res);
      case 'nearby':
        return await handleNearby(req, res);
      case 'save':
        return await handleSave(req, res);
      case 'list':
        return await handleList(req, res);
      case 'delete':
        return await handleDelete(req, res);
      default:
        return res.status(404).json({ error: 'Action not found' });
    }
  } catch (error) {
    console.error(`Routes ${action} error:`, error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// Optimize Handler
async function handleOptimize(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Verify authentication
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.substring(7);
  const decoded = jwt.verify(token, getJwtSecret()) as { userId: string };

  const { eventIds, currentLocation, prioritizeStarred = true, minStayMinutes = 15 } = req.body;

  // Validate minStayMinutes if provided
  if (minStayMinutes !== undefined) {
    const minStay = typeof minStayMinutes === 'number' ? minStayMinutes : parseInt(String(minStayMinutes));
    if (isNaN(minStay) || minStay < 0 || minStay > 1440) {
      return res.status(400).json({ error: 'minStayMinutes must be between 0 and 1440 (24 hours)' });
    }
  }

  if (!eventIds || !Array.isArray(eventIds) || eventIds.length === 0) {
    return res.status(400).json({ error: 'Event IDs array is required' });
  }

  // Validate array size
  if (eventIds.length > 100) {
    return res.status(400).json({ error: 'Maximum 100 event IDs allowed' });
  }

  // Validate event IDs are strings
  if (!eventIds.every((id: any) => typeof id === 'string' && id.length > 0)) {
    return res.status(400).json({ error: 'All event IDs must be non-empty strings' });
  }

  // Validate currentLocation coordinates if provided
  if (currentLocation) {
    const lat = typeof currentLocation.lat === 'number' ? currentLocation.lat : parseFloat(currentLocation.lat);
    const lng = typeof currentLocation.lng === 'number' ? currentLocation.lng : parseFloat(currentLocation.lng);
    
    if (isNaN(lat) || isNaN(lng)) {
      return res.status(400).json({ error: 'Invalid current location coordinates' });
    }
    
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return res.status(400).json({ error: 'Current location coordinates out of valid range' });
    }
  }

  // Get user's skipped events
  const skippedEvents = await query<{ event_id: string }>(
    'SELECT event_id FROM user_skipped_events WHERE user_id = $1',
    [decoded.userId]
  );
  const skippedEventIds = skippedEvents.map((e) => e.event_id);

  // Get user's starred events
  // Handle missing table gracefully - if table doesn't exist, return empty array
  let starredEventIds: string[] = [];
  try {
    const starredEvents = await query<{ event_id: string }>(
      'SELECT event_id FROM user_starred_events WHERE user_id = $1',
      [decoded.userId]
    );
    starredEventIds = starredEvents.map((e) => e.event_id);
  } catch (error: any) {
    // If table doesn't exist, log warning but don't fail the request
    if (error?.message?.includes('does not exist') || error?.code === '42P01') {
      console.warn(`[routes/[action].ts] ⚠️ user_starred_events table does not exist. Please run migration: database/migrations/003_add_starred_events.sql`);
      starredEventIds = []; // Return empty array - no events are starred
    } else {
      // Re-throw other database errors
      throw error;
    }
  }

  // Filter out skipped events
  const validEventIds = eventIds.filter((id: string) => !skippedEventIds.includes(id));

  if (validEventIds.length === 0) {
    return res.status(400).json({ error: 'No valid events to optimize' });
  }

  // Get events from database (both tables)
  let events: any[] = [];
  try {
    events = await query(
      `SELECT id, title, location, lat, lng, start_time, end_time 
       FROM (
         SELECT id, title, location, lat, lng, start_time, end_time FROM events WHERE id = ANY($1::uuid[])
         UNION ALL
         SELECT id, title, location, lat, lng, start_time, end_time FROM events_calendar2 WHERE id = ANY($1::uuid[])
       ) AS combined_events`,
      [validEventIds]
    );
  } catch (error: any) {
    // Fallback to single table if events_calendar2 doesn't exist
    if (error?.message?.includes('does not exist') || error?.code === '42P01') {
      events = await query(
        `SELECT id, title, location, lat, lng, start_time, end_time 
         FROM events 
         WHERE id = ANY($1::uuid[])`,
        [validEventIds]
      );
    } else {
      throw error;
    }
  }

  if (events.length === 0) {
    return res.status(404).json({ error: 'Events not found' });
  }

  // Optimize route
  const optimizedRoute = await optimizeRoute(
    events, 
    currentLocation, 
    starredEventIds, 
    prioritizeStarred, 
    minStayMinutes
  );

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
}

// Nearby Handler
async function handleNearby(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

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

  // Validate coordinate ranges
  if (userLat < -90 || userLat > 90) {
    return res.status(400).json({ error: 'Latitude must be between -90 and 90' });
  }
  if (userLng < -180 || userLng > 180) {
    return res.status(400).json({ error: 'Longitude must be between -180 and 180' });
  }
  if (isNaN(radiusMiles) || radiusMiles <= 0 || radiusMiles > 100) {
    return res.status(400).json({ error: 'Radius must be between 0 and 100 miles' });
  }

  // Get user's skipped events
  const skippedEvents = await query<{ event_id: string }>(
    'SELECT event_id FROM user_skipped_events WHERE user_id = $1',
    [decoded.userId]
  );
  const skippedEventIds = skippedEvents.map((e) => e.event_id);

  // Get user's starred events
  // Handle missing table gracefully - if table doesn't exist, return empty array
  let starredEventIds: string[] = [];
  try {
    const starredEvents = await query<{ event_id: string }>(
      'SELECT event_id FROM user_starred_events WHERE user_id = $1',
      [decoded.userId]
    );
    starredEventIds = starredEvents.map((e) => e.event_id);
  } catch (error: any) {
    // If table doesn't exist, log warning but don't fail the request
    if (error?.message?.includes('does not exist') || error?.code === '42P01') {
      console.warn(`[routes/[action].ts] ⚠️ user_starred_events table does not exist. Please run migration: database/migrations/003_add_starred_events.sql`);
      starredEventIds = []; // Return empty array - no events are starred
    } else {
      // Re-throw other database errors
      throw error;
    }
  }

  // Get all upcoming events from both tables
  let events: any[] = [];
  const queryParams: any[] = [];
  let paramCount = 1;
  
  let queryString = `
    SELECT 
      id, title, location, address, lat, lng, start_time, end_time, strip_zone
    FROM (
      SELECT 
        id, title, location, address, lat, lng, start_time, end_time, strip_zone
      FROM events
      WHERE start_time > NOW()
      ${skippedEventIds.length > 0 ? `AND id != ALL($${paramCount}::uuid[])` : ''}
      UNION ALL
      SELECT 
        id, title, location, address, lat, lng, start_time, end_time, strip_zone
      FROM events_calendar2
      WHERE start_time > NOW()
      ${skippedEventIds.length > 0 ? `AND id != ALL($${paramCount}::uuid[])` : ''}
    ) AS combined_events
    ORDER BY start_time ASC LIMIT 100
  `;
  
  if (skippedEventIds.length > 0) {
    queryParams.push(skippedEventIds);
  }
  
  try {
    events = await query(queryString, queryParams.length > 0 ? queryParams : []);
  } catch (error: any) {
    // Fallback to single table if events_calendar2 doesn't exist
    if (error?.message?.includes('does not exist') || error?.code === '42P01') {
      queryString = `
        SELECT 
          id, title, location, address, lat, lng, start_time, end_time, strip_zone
        FROM events
        WHERE start_time > NOW()
        ${skippedEventIds.length > 0 ? `AND id != ALL($1::uuid[])` : ''}
        ORDER BY start_time ASC LIMIT 100
      `;
      events = await query(queryString, queryParams.length > 0 ? queryParams : []);
    } else {
      throw error;
    }
  }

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
}

// Save Handler
async function handleSave(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.substring(7);
  const decoded = jwt.verify(token, getJwtSecret()) as { userId: string };

  const { name, eventIds, optimizedOrder } = req.body;

  if (!name || !eventIds || !Array.isArray(eventIds)) {
    return res.status(400).json({ error: 'Name and event IDs are required' });
  }

  // Validate input lengths and sizes
  if (typeof name !== 'string' || name.length === 0 || name.length > 255) {
    return res.status(400).json({ error: 'Name must be a string between 1 and 255 characters' });
  }

  if (eventIds.length === 0) {
    return res.status(400).json({ error: 'At least one event ID is required' });
  }

  if (eventIds.length > 100) {
    return res.status(400).json({ error: 'Maximum 100 event IDs allowed' });
  }

  // Validate event IDs are strings/UUIDs
  if (!eventIds.every((id: any) => typeof id === 'string' && id.length > 0)) {
    return res.status(400).json({ error: 'All event IDs must be non-empty strings' });
  }

  // Deactivate existing routes with same name
  await query(
    'UPDATE user_routes SET is_active = false WHERE user_id = $1 AND name = $2',
    [decoded.userId, name]
  );

  // Create new route
  const result = await queryOne<{ id: string }>(
    `INSERT INTO user_routes (user_id, name, event_ids, optimized_order, is_active)
     VALUES ($1, $2, $3, $4, true)
     RETURNING id`,
    [decoded.userId, name, eventIds, optimizedOrder || eventIds.map((_: any, i: number) => i)]
  );

  return res.status(200).json({
    success: true,
    routeId: result?.id,
  });
}

// List Handler
async function handleList(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.substring(7);
  const decoded = jwt.verify(token, getJwtSecret()) as { userId: string };

  const routes = await query(
    `SELECT id, name, event_ids, optimized_order, is_active, created, updated
     FROM user_routes
     WHERE user_id = $1
     ORDER BY updated DESC`,
    [decoded.userId]
  );

  return res.status(200).json({
    routes: routes.map((route: any) => ({
      id: route.id,
      name: route.name,
      eventIds: route.event_ids,
      optimizedOrder: route.optimized_order,
      isActive: route.is_active,
      created: route.created,
      updated: route.updated,
    })),
  });
}

// Delete Handler
async function handleDelete(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'DELETE') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.substring(7);
  const decoded = jwt.verify(token, getJwtSecret()) as { userId: string };

  const { routeId } = req.query;

  if (!routeId || typeof routeId !== 'string') {
    return res.status(400).json({ error: 'Route ID is required' });
  }

  // Validate UUID format
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(routeId)) {
    return res.status(400).json({ error: 'Invalid route ID format' });
  }

  // Verify route exists and belongs to user before deletion
  const route = await queryOne<{ id: string }>(
    'SELECT id FROM user_routes WHERE id = $1 AND user_id = $2',
    [routeId, decoded.userId]
  );

  if (!route) {
    return res.status(404).json({ error: 'Route not found or access denied' });
  }

  await query(
    'DELETE FROM user_routes WHERE id = $1 AND user_id = $2',
    [routeId, decoded.userId]
  );

  return res.status(200).json({ success: true });
}

// Helper functions
async function optimizeRoute(
  events: any[], 
  currentLocation?: { lat: number; lng: number },
  starredEventIds: string[] = [],
  prioritizeStarred: boolean = true,
  minStayMinutes: number = 15
) {
  const client = new Client({});
  const apiKey = process.env.GOOGLE_MAPS_API_KEY || '';

  // Validate events array
  if (!events || events.length === 0) {
    throw new Error('No events provided for optimization');
  }

  // Validate event coordinates and add starred status
  let validEvents = events
    .filter((e: any) => 
      e && e.lat && e.lng && !isNaN(parseFloat(e.lat)) && !isNaN(parseFloat(e.lng))
    )
    .map((e: any) => ({
      ...e,
      starred: starredEventIds.includes(e.id),
    }));

  if (validEvents.length === 0) {
    throw new Error('No events with valid coordinates');
  }

  // Prioritize starred events if enabled
  if (prioritizeStarred) {
    const starred = validEvents.filter((e: any) => e.starred);
    const nonStarred = validEvents.filter((e: any) => !e.starred);
    const sortByStartTime = (a: any, b: any) => 
      new Date(a.start_time).getTime() - new Date(b.start_time).getTime();
    validEvents = [...starred.sort(sortByStartTime), ...nonStarred.sort(sortByStartTime)];
  } else {
    validEvents.sort((a: any, b: any) => 
      new Date(a.start_time).getTime() - new Date(b.start_time).getTime()
    );
  }

  // Simple nearest neighbor algorithm
  const firstEvent = validEvents[0];
  const startPoint = currentLocation || { 
    lat: parseFloat(firstEvent.lat), 
    lng: parseFloat(firstEvent.lng) 
  };
  const remaining = [...validEvents];
  const order: string[] = [];
  let totalTime = 0;
  let totalDistance = 0;
  let lastEventEnd: Date | null = null;

  let current = startPoint;

  while (remaining.length > 0) {
    // Find nearest event
    if (!remaining[0] || !remaining[0].lat || !remaining[0].lng) {
      remaining.shift();
      continue;
    }
    
    let nearest = remaining[0];
    const firstLat = parseFloat(remaining[0].lat);
    const firstLng = parseFloat(remaining[0].lng);
    
    if (isNaN(firstLat) || isNaN(firstLng)) {
      remaining.shift();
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
      // Validate minimum stay requirement
      const eventStart = new Date(nearest.start_time);
      const eventEnd = new Date(nearest.end_time);
      const now = new Date();
      
      // Calculate arrival time
      let arrivalTime: Date;
      if (order.length === 0) {
        arrivalTime = eventStart > now ? eventStart : now;
      } else {
        arrivalTime = lastEventEnd 
          ? new Date(lastEventEnd.getTime() + travelTime * 60 * 1000)
          : eventStart;
      }

      // Check if we can arrive before event ends
      if (arrivalTime > eventEnd) {
        remaining.splice(nearestIndex, 1);
        continue;
      }

      // Calculate available time at event
      const actualStart = arrivalTime > eventStart ? arrivalTime : eventStart;
      const availableTime = (eventEnd.getTime() - actualStart.getTime()) / (1000 * 60); // minutes

      // Check minimum stay requirement
      if (availableTime < minStayMinutes) {
        remaining.splice(nearestIndex, 1);
        continue;
      }

      // Event is valid - add to route
      order.push(nearest.id);
      totalTime += travelTime;
      lastEventEnd = eventEnd;
      const nearestLat = parseFloat(nearest.lat);
      const nearestLng = parseFloat(nearest.lng);
      if (!isNaN(nearestLat) && !isNaN(nearestLng)) {
        current = { lat: nearestLat, lng: nearestLng };
      }
      remaining.splice(nearestIndex, 1);
    } else {
      break;
    }
  }

  // Validate that we have at least one event in the order
  if (order.length === 0) {
    throw new Error('No valid events could be optimized');
  }

  // Calculate efficiency savings (vs chronological order)
  const chronologicalTime = calculateChronologicalTime(validEvents);
  const efficiencySavings = Math.max(0, chronologicalTime - totalTime);

  // Map order IDs to events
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

