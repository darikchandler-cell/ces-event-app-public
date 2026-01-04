import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query, queryOne } from '../utils/db';
import jwt from 'jsonwebtoken';
import { google } from 'googleapis';
import { getJwtSecret } from '../utils/auth';
import { setCorsHeaders, handleCorsPreflight } from '../utils/cors';
import { determineStripZone, geocodeLocation } from '../utils/location';
import { 
  formatDateForGoogleCalendar, 
  parseGoogleCalendarDate, 
  toISOStringForAPI,
  getEventTimezone 
} from '../utils/timezone';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Set CORS headers for all requests
  setCorsHeaders(req, res);

  // Handle CORS preflight
  if (handleCorsPreflight(req, res)) {
    return;
  }

  // Extract action from URL path or query parameter
  // Vercel dynamic routes: /api/calendar/events -> req.query.action should be 'events'
  // Multiple fallback methods to ensure it works in all environments
  let action = '';
  
  try {
    // Method 1: Try req.query.action (Vercel production default)
    // In production, Vercel automatically populates req.query.action for [action].ts files
    if (req.query && typeof req.query.action === 'string' && req.query.action) {
      action = req.query.action;
      console.log(`[calendar/[action].ts] Action from req.query.action: ${action}`);
    } else if (req.query && Array.isArray(req.query.action) && req.query.action.length > 0) {
      // Handle array case (shouldn't happen but be defensive)
      action = String(req.query.action[0]);
      console.log(`[calendar/[action].ts] Action from req.query.action (array): ${action}`);
    }
    
    // Method 2: Extract from req.url if available
    if (!action && req.url) {
      try {
        const urlParts = req.url.split('?')[0].split('/').filter(Boolean);
        const calendarIndex = urlParts.indexOf('calendar');
        if (calendarIndex >= 0 && urlParts[calendarIndex + 1]) {
          action = urlParts[calendarIndex + 1];
          console.log(`[calendar/[action].ts] Action from req.url: ${action} (URL: ${req.url})`);
        }
      } catch (urlError) {
        console.warn(`[calendar/[action].ts] Error parsing req.url:`, urlError);
      }
    }
    
    // Method 3: Try to extract from request path in headers
    if (!action && req.headers && req.headers['x-vercel-path']) {
      try {
        const path = String(req.headers['x-vercel-path']);
        const urlParts = path.split('?')[0].split('/').filter(Boolean);
        const calendarIndex = urlParts.indexOf('calendar');
        if (calendarIndex >= 0 && urlParts[calendarIndex + 1]) {
          action = urlParts[calendarIndex + 1];
          console.log(`[calendar/[action].ts] Action from x-vercel-path header: ${action}`);
        }
      } catch (headerError) {
        console.warn(`[calendar/[action].ts] Error parsing x-vercel-path header:`, headerError);
      }
    }
  } catch (extractionError) {
    console.error(`[calendar/[action].ts] Error during action extraction:`, extractionError);
  }
  
  // Log final action value for debugging
  if (!action) {
    console.warn(`[calendar/[action].ts] ⚠️ Could not extract action. req.url: ${req.url}, req.query:`, req.query);
    return res.status(404).json({ 
      error: 'Action not found',
      debug: {
        url: req.url,
        query: req.query,
        hasHeaders: !!req.headers
      }
    });
  }
  
  console.log(`[calendar/[action].ts] ✅ Final action: ${action}`);

  try {
    switch (action) {
      case 'events':
        return await handleEvents(req, res);
      case 'sync':
        return await handleSync(req, res);
      case 'create':
        return await handleCreate(req, res);
      case 'stats':
        return await handleStats(req, res);
      case 'compare-counts':
        return await handleCompareCounts(req, res);
      case 'diagnostic':
        return await handleDiagnostic(req, res);
      default:
        console.warn(`[calendar/[action].ts] Unknown action: ${action}`);
        return res.status(404).json({ error: `Action '${action}' not found` });
    }
  } catch (error: any) {
    console.error(`Calendar ${action} error:`, error);
    console.error('Error stack:', error?.stack);
    console.error('Error message:', error?.message);
    return res.status(500).json({ 
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? error?.message : undefined,
      action: action || 'unknown'
    });
  }
}

// Events Handler
async function handleEvents(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'GET') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    // Verify authentication
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const token = authHeader.substring(7);
    let decoded: { userId: string };
    
    try {
      decoded = jwt.verify(token, getJwtSecret()) as { userId: string };
    } catch (jwtError: any) {
      return res.status(401).json({ 
        error: 'Invalid or expired token',
        details: jwtError.message === 'jwt malformed' ? 'Token format is invalid' : jwtError.message
      });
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
      console.warn(`[calendar/[action].ts] ⚠️ user_starred_events table does not exist. Please run migration: database/migrations/003_add_starred_events.sql`);
      starredEventIds = []; // Return empty array - no events are starred
    } else {
      // Re-throw other database errors
      throw error;
    }
  }

  // Build query
  const filters: string[] = [];
  const params: any[] = [];
  let paramCount = 1;

  // Default to including skipped events (show all events by default)
  const includeSkippedParam = req.query.includeSkipped;
  const includeSkippedParamValue = Array.isArray(includeSkippedParam) ? includeSkippedParam[0] : includeSkippedParam;
  const includeSkipped = includeSkippedParamValue === undefined || includeSkippedParamValue === 'true';
  const excludeSkipped = includeSkippedParamValue === 'false';
  
  // ONLY add the filter if explicitly excluding skipped events
  if (skippedEventIds.length > 0 && excludeSkipped) {
    filters.push(`id != ALL($${paramCount}::uuid[])`);
    params.push(skippedEventIds);
    paramCount++;
  }

  // Date filters
  if (req.query.startDate) {
    const startDateStr = String(req.query.startDate);
    const startDate = new Date(startDateStr);
    if (isNaN(startDate.getTime())) {
      return res.status(400).json({ error: 'Invalid startDate format. Use ISO 8601 format.' });
    }
    filters.push(`start_time >= $${paramCount}`);
    params.push(startDate);
    paramCount++;
  }

  if (req.query.endDate) {
    const endDateStr = String(req.query.endDate);
    const endDate = new Date(endDateStr);
    if (isNaN(endDate.getTime())) {
      return res.status(400).json({ error: 'Invalid endDate format. Use ISO 8601 format.' });
    }
    filters.push(`start_time <= $${paramCount}`);
    params.push(endDate);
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
  const pageRaw = req.query.page ? parseInt(req.query.page as string, 10) : 1;
  const limitRaw = req.query.limit ? parseInt(req.query.limit as string, 10) : 500;
  
  // Validate pagination parameters
  if (isNaN(pageRaw) || pageRaw < 1) {
    return res.status(400).json({ error: 'Page must be a positive integer' });
  }
  if (isNaN(limitRaw) || limitRaw < 1 || limitRaw > 500) {
    return res.status(400).json({ error: 'Limit must be between 1 and 500' });
  }
  
  const page = pageRaw;
  const limit = limitRaw;
  const offset = (page - 1) * limit;

  const whereClause = filters.length > 0 ? `WHERE ${filters.join(' AND ')}` : '';
  
  // Get total count for pagination
  const countQuery = `SELECT COUNT(*) as total FROM events ${whereClause}`;
  const countResult = await query<{ total: string }>(countQuery, params);
  const total = parseInt(countResult[0]?.total || '0');
  
  // Get total events in database (no filters) for comparison
  const dbTotalResult = await query<{ count: string }>('SELECT COUNT(*) as count FROM events');
  const dbTotal = parseInt(dbTotalResult[0]?.count || '0');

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
  const totalPages = Math.ceil(total / limit);
  const hasMore = total > offset + events.length;

  return res.status(200).json({
    events: events.map((event) => {
      // Convert database timestamps to ISO strings for API response
      const startTime = event.start_time instanceof Date 
        ? toISOStringForAPI(event.start_time)
        : toISOStringForAPI(new Date(event.start_time));
      const endTime = event.end_time instanceof Date
        ? toISOStringForAPI(event.end_time)
        : toISOStringForAPI(new Date(event.end_time));
      
      return {
        id: event.id,
        googleEventId: event.google_event_id,
        title: event.title,
        location: event.location,
        address: event.address,
        startTime,
        endTime,
        description: event.description,
        zone: event.strip_zone,
        lat: parseFloat(event.lat) || null,
        lng: parseFloat(event.lng) || null,
        starred: starredEventIds.includes(event.id),
      };
    }),
    count: events.length,
    total,
    page,
    limit,
    totalPages,
    hasMore,
    diagnostic: {
      totalInDatabase: dbTotal,
      totalMatchingFilters: total,
      filteredOut: dbTotal - total,
      skippedEventsCount: skippedEventIds.length,
      filtersApplied: filters.length,
      includeSkipped: includeSkipped,
    },
  });
  } catch (error: any) {
    console.error('[handleEvents] Error:', error);
    console.error('[handleEvents] Error stack:', error?.stack);
    console.error('[handleEvents] Error message:', error?.message);
    return res.status(500).json({ 
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? error?.message : undefined
    });
  }
}

// Sync Handler
async function handleSync(req: VercelRequest, res: VercelResponse) {
  // Allow GET for cron jobs, POST for manual sync
  if (req.method !== 'POST' && req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Verify cron secret for GET requests
  if (req.method === 'GET') {
    const isVercelCron = req.headers['x-vercel-cron'] === '1';
    const cronSecret = req.headers['x-vercel-cron-secret'] || req.query.secret;
    const expectedSecret = process.env.CRON_SECRET;
    
    if (expectedSecret && !isVercelCron && cronSecret !== expectedSecret) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
  }

  // Get service account credentials
  let serviceAccount: { client_email?: string; private_key?: string } = {};
  try {
    const serviceAccountStr = process.env.GOOGLE_CALENDAR_SERVICE_ACCOUNT;
    if (serviceAccountStr) {
      serviceAccount = JSON.parse(serviceAccountStr);
    }
  } catch {
    return res.status(500).json({ error: 'Invalid Google Calendar service account configuration' });
  }
  let calendarId = process.env.GOOGLE_CALENDAR_ID;
  const originalCalendarId = calendarId;
  
  if (calendarId) {
    calendarId = calendarId.trim();
  }

  if (!serviceAccount.client_email || !calendarId) {
    return res.status(500).json({ 
      error: 'Google Calendar not configured',
      details: !serviceAccount.client_email ? 'Missing service account email' : 'Missing calendar ID'
    });
  }

  // Authenticate with Google
  const auth = new google.auth.JWT(
    serviceAccount.client_email,
    undefined,
    serviceAccount.private_key,
    ['https://www.googleapis.com/auth/calendar.readonly']
  );

  const calendar = google.calendar({ version: 'v3', auth });

  // Fetch events from calendar
  const now = new Date();
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + 180);

  // Fetch all events with pagination support
  let allEvents: any[] = [];
  let pageToken: string | undefined = undefined;
  let pageCount = 0;
  const maxPages = 100;

  try {
    do {
      pageCount++;
      if (pageCount > maxPages) {
        break;
      }

      const requestParams: any = {
        calendarId: calendarId,
        timeMin: now.toISOString(),
        timeMax: futureDate.toISOString(),
        singleEvents: true,
        orderBy: 'startTime',
        maxResults: 2500,
        showDeleted: false,
      };

      if (pageToken) {
        requestParams.pageToken = pageToken;
      }

      const response = await calendar.events.list(requestParams);
      
      const events = response.data.items || [];
      allEvents = allEvents.concat(events);
      pageToken = response.data.nextPageToken || undefined;

      if (!pageToken) {
        break;
      }
    } while (pageToken);
  } catch (googleError: any) {
    const errorMsg = googleError?.message || String(googleError);
    const errorCode = googleError?.code;
    const statusCode = googleError?.response?.status;
    
    if (errorMsg.includes('not found') || errorMsg.includes('404') || statusCode === 404 || errorCode === 404) {
      return res.status(500).json({ 
        error: 'Calendar not found. Please check the calendar ID.',
        details: {
          calendarId: calendarId.trim(),
          calendarIdLength: calendarId?.length || 0,
          serviceAccountEmail: serviceAccount.client_email,
          message: errorMsg,
          code: errorCode,
          status: statusCode,
        }
      });
    }
    if (errorMsg.includes('permission') || errorMsg.includes('403') || statusCode === 403 || errorCode === 403) {
      return res.status(500).json({ 
        error: 'Permission denied. Service account needs access to the calendar.',
        details: {
          calendarId: calendarId,
          serviceAccountEmail: serviceAccount.client_email,
          message: errorMsg,
        }
      });
    }
    throw googleError;
  }

  const events = allEvents;
  let synced = 0;
  let updated = 0;
  let errors = 0;
  let skippedNoId = 0;
  let skippedNoSummary = 0;
  let skippedNoDates = 0;

  // Optimize: Fetch all existing events in one query
  const validEventIds = events
    .filter(e => e.id && (e.summary || e.title))
    .map(e => e.id)
    .filter(Boolean);
  
  const existingEventsMap = new Map<string, string>();
  
  if (validEventIds.length > 0) {
    const EXISTING_BATCH_SIZE = 100;
    for (let i = 0; i < validEventIds.length; i += EXISTING_BATCH_SIZE) {
      const batch = validEventIds.slice(i, i + EXISTING_BATCH_SIZE);
      const placeholders = batch.map((_, idx) => `$${idx + 1}`).join(',');
      const existingBatch = await query<{ id: string; google_event_id: string }>(
        `SELECT id, google_event_id FROM events WHERE google_event_id IN (${placeholders})`,
        batch
      );
      existingBatch.forEach(e => {
        existingEventsMap.set(e.google_event_id, e.id);
      });
    }
  }

  // Process events in batches
  const PROCESS_BATCH_SIZE = 25;
  let processedCount = 0;
  
  for (let i = 0; i < events.length; i += PROCESS_BATCH_SIZE) {
    const batch = events.slice(i, i + PROCESS_BATCH_SIZE);
    
    for (const event of batch) {
      try {
        processedCount++;
        
        if (!event.id) {
          skippedNoId++;
          continue;
        }
        const eventTitle = event.summary || event.title || 'Untitled Event';
        if (!eventTitle || eventTitle.trim() === '') {
          skippedNoSummary++;
          continue;
        }

        const startTime = event.start?.dateTime || event.start?.date;
        const endTime = event.end?.dateTime || event.end?.date;

        if (!startTime || !endTime) {
          skippedNoDates++;
          continue;
        }

        const stripZone = determineStripZone(event.location || '');
        
        // Geocode the event location from Google Calendar - use only the address, no hardcoding
        let lat: number | null = null;
        let lng: number | null = null;
        
        if (event.location && event.location.trim() !== '') {
          try {
            const geocodeResult = await geocodeLocation(event.location);
            if (geocodeResult && geocodeResult.lat !== null && geocodeResult.lng !== null) {
              lat = geocodeResult.lat;
              lng = geocodeResult.lng;
              // Only log first few to avoid spam
              if (updated + created < 5) {
                console.log(`[handleSync] ✅ Geocoded "${event.location}" to (${lat}, ${lng}) for event ${event.id}`);
              }
            } else {
              // Only log first few to avoid spam
              if (updated + created < 5) {
                console.warn(`[handleSync] ⚠️ Geocoding returned null for location "${event.location}" for event ${event.id}`);
              }
            }
          } catch (geocodeError) {
            // Only log first few to avoid spam
            if (updated + created < 5) {
              console.warn(`[handleSync] ❌ Failed to geocode location "${event.location}" for event ${event.id}:`, geocodeError);
            }
            // Set to null if geocoding fails - no hardcoded defaults
            lat = null;
            lng = null;
          }
        } else {
          // No location provided - set to null
          lat = null;
          lng = null;
        }

        const existingId = existingEventsMap.get(event.id);

        // Parse dates from Google Calendar with proper timezone handling
        let startDate: Date;
        let endDate: Date;
        try {
          startDate = parseGoogleCalendarDate(startTime, event.start?.timeZone);
          endDate = parseGoogleCalendarDate(endTime, event.end?.timeZone);
        } catch (parseError) {
          console.error(`Error parsing dates for event ${event.id}:`, parseError);
          errors++;
          continue;
        }
        
        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
          errors++;
          continue;
        }

        const description = event.description 
          ? String(event.description).trim() 
          : '';

        if (existingId) {
          await query(
            `UPDATE events 
             SET title = $1, location = $2, address = $3, start_time = $4, end_time = $5, 
                 description = $6, strip_zone = $7, lat = $8, lng = $9, updated_at = NOW()
             WHERE id = $10`,
            [
              eventTitle,
              event.location || '',
              event.location || '',
              startDate,
              endDate,
              description,
              stripZone,
              lat,
              lng,
              existingId,
            ]
          );
          updated++;
        } else {
          try {
            await query(
              `INSERT INTO events 
               (google_event_id, title, location, address, start_time, end_time, description, strip_zone, lat, lng)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
               ON CONFLICT (google_event_id) DO UPDATE SET
                 title = EXCLUDED.title,
                 location = EXCLUDED.location,
                 address = EXCLUDED.address,
                 start_time = EXCLUDED.start_time,
                 end_time = EXCLUDED.end_time,
                 description = EXCLUDED.description,
                 strip_zone = EXCLUDED.strip_zone,
                 lat = EXCLUDED.lat,
                 lng = EXCLUDED.lng,
                 updated_at = NOW()`,
              [
                event.id,
                eventTitle,
                event.location || '',
                event.location || '',
                startDate,
                endDate,
                description,
                stripZone,
                lat,
                lng,
              ]
            );
            synced++;
          } catch (insertError: any) {
            if (insertError?.message?.includes('duplicate') || insertError?.code === '23505') {
              const existingId = existingEventsMap.get(event.id);
              if (existingId) {
                await query(
                  `UPDATE events 
                   SET title = $1, location = $2, address = $3, start_time = $4, end_time = $5, 
                       description = $6, strip_zone = $7, lat = $8, lng = $9, updated_at = NOW()
                   WHERE id = $10`,
                  [
                    eventTitle,
                    event.location || '',
                    event.location || '',
                    startDate,
                    endDate,
                    description,
                    stripZone,
                    lat,
                    lng,
                    existingId,
                  ]
                );
                updated++;
              } else {
                throw insertError;
              }
            } else {
              throw insertError;
            }
          }
        }
      } catch (error: any) {
        console.error(`Error syncing event ${event.id}:`, error);
        errors++;
      }
    }
  }

  const dbTotalResult = await query<{ count: string }>('SELECT COUNT(*) as count FROM events');
  const dbTotal = parseInt(dbTotalResult[0]?.count || '0');
  const totalProcessed = synced + updated + errors + skippedNoId + skippedNoSummary + skippedNoDates;

  return res.status(200).json({
    success: true,
    synced,
    updated,
    errors,
    total: events.length,
    pagesFetched: pageCount,
    dbTotal,
    totalProcessed,
    skipped: {
      noId: skippedNoId,
      noSummary: skippedNoSummary,
      noDates: skippedNoDates,
      total: skippedNoId + skippedNoSummary + skippedNoDates,
    },
    diagnostic: {
      eventsFromGoogle: events.length,
      eventsProcessed: totalProcessed,
      eventsInDatabase: dbTotal,
      allEventsAccountedFor: totalProcessed === events.length,
    },
    timestamp: new Date().toISOString(),
  });
}

// Create Handler
async function handleCreate(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Only POST is supported for creating events.' });
  }

  // Verify authentication
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.substring(7);
  try {
    jwt.verify(token, getJwtSecret()) as { userId: string };
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  // Validate request body
  const { title, location, startTime, endTime, description } = req.body;

  if (!title || !startTime || !endTime) {
    return res.status(400).json({ 
      error: 'Missing required fields',
      required: ['title', 'startTime', 'endTime']
    });
  }

  // Validate dates
  const startDate = new Date(startTime);
  const endDate = new Date(endTime);

  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
    return res.status(400).json({ error: 'Invalid date format. Use ISO 8601 format.' });
  }

  if (endDate <= startDate) {
    return res.status(400).json({ error: 'End time must be after start time' });
  }

  // Get service account credentials
  let serviceAccount: { client_email?: string; private_key?: string } = {};
  try {
    const serviceAccountStr = process.env.GOOGLE_CALENDAR_SERVICE_ACCOUNT;
    if (serviceAccountStr) {
      serviceAccount = JSON.parse(serviceAccountStr);
    }
  } catch {
    return res.status(500).json({ error: 'Invalid Google Calendar service account configuration' });
  }
  const calendarId = process.env.GOOGLE_CALENDAR_ID;

  if (!serviceAccount.client_email || !calendarId) {
    return res.status(500).json({ 
      error: 'Google Calendar not configured',
      details: !serviceAccount.client_email ? 'Missing service account email' : 'Missing calendar ID'
    });
  }

  // Authenticate with Google
  const auth = new google.auth.JWT(
    serviceAccount.client_email,
    undefined,
    serviceAccount.private_key,
    ['https://www.googleapis.com/auth/calendar']
  );

  const calendar = google.calendar({ version: 'v3', auth });

  // Determine strip zone and geocode location
  const stripZone = determineStripZone(location || '');
  const geocodeResult = await geocodeLocation(location || '');
      // Use geocoded coordinates, or null if geocoding failed - no hardcoded defaults
      const lat = geocodeResult?.lat ?? null;
      const lng = geocodeResult?.lng ?? null;

  // Create event in Google Calendar
  // Format dates in Pacific timezone for Google Calendar API
  const googleEvent = {
    summary: title,
    location: location || '',
    description: description || '',
    start: {
      dateTime: formatDateForGoogleCalendar(startDate),
      timeZone: getEventTimezone(),
    },
    end: {
      dateTime: formatDateForGoogleCalendar(endDate),
      timeZone: getEventTimezone(),
    },
  };

  let createdEvent;
  try {
    const response = await calendar.events.insert({
      calendarId: calendarId,
      requestBody: googleEvent,
    });
    createdEvent = response.data;
  } catch (googleError: any) {
    const statusCode = googleError?.response?.status;

    if (statusCode === 403) {
      return res.status(500).json({ 
        error: 'Permission denied. Service account needs write access to the calendar.',
        details: {
          calendarId: calendarId,
          serviceAccountEmail: serviceAccount.client_email,
        }
      });
    }
    if (statusCode === 404) {
      return res.status(500).json({ 
        error: 'Calendar not found. Please check the calendar ID.',
        details: {
          calendarId: calendarId,
          serviceAccountEmail: serviceAccount.client_email,
        }
      });
    }
    throw googleError;
  }

  if (!createdEvent?.id) {
    return res.status(500).json({ error: 'Failed to create event in Google Calendar' });
  }

  // Store event in database
  const eventId = await queryOne<{ id: string }>(
    `INSERT INTO events 
     (google_event_id, title, location, address, start_time, end_time, description, strip_zone, lat, lng)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING id`,
    [
      createdEvent.id,
      title,
      location || '',
      location || '',
      startDate,
      endDate,
      description || '',
      stripZone,
      lat,
      lng,
    ]
  );

  if (!eventId) {
    return res.status(500).json({ error: 'Failed to store event in database' });
  }

  return res.status(201).json({
    success: true,
    event: {
      id: eventId.id,
      googleEventId: createdEvent.id,
      title,
      location: location || '',
      address: location || '',
      startTime: toISOStringForAPI(startDate),
      endTime: toISOStringForAPI(endDate),
      description: description || '',
      zone: stripZone,
      lat: parseFloat(lat.toString()),
      lng: parseFloat(lng.toString()),
    },
    googleCalendarUrl: createdEvent.htmlLink,
  });
}

// Stats Handler
async function handleStats(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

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

  // Check last sync time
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
}

// Compare Counts Handler
async function handleCompareCounts(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Get database count
  const dbResult = await query<{ count: string }>('SELECT COUNT(*) as count FROM events');
  const dbCount = parseInt(dbResult[0]?.count || '0');

  // Get Google Calendar count
  let googleCount = 0;
  let googleError: string | null = null;
  let googleEvents: any[] = [];

  try {
    let serviceAccount: { client_email?: string; private_key?: string } = {};
    try {
      const serviceAccountStr = process.env.GOOGLE_CALENDAR_SERVICE_ACCOUNT;
      if (serviceAccountStr) {
        serviceAccount = JSON.parse(serviceAccountStr);
      }
    } catch {
      googleError = 'Invalid Google Calendar service account configuration';
      throw new Error(googleError);
    }

    let calendarId = process.env.GOOGLE_CALENDAR_ID;
    if (!calendarId) {
      googleError = 'GOOGLE_CALENDAR_ID not configured';
      throw new Error(googleError);
    }

    calendarId = calendarId.trim();

    if (!serviceAccount.client_email || !serviceAccount.private_key) {
      googleError = 'Google Calendar service account missing required fields';
      throw new Error(googleError);
    }

    const auth = new google.auth.JWT({
      email: serviceAccount.client_email,
      key: serviceAccount.private_key,
      scopes: ['https://www.googleapis.com/auth/calendar.readonly'],
    });

    const calendar = google.calendar({ version: 'v3', auth });

    const now = new Date();
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 90);

    let allGoogleEvents: any[] = [];
    let pageToken: string | undefined;
    let pageCount = 0;
    const maxPages = 100;

    do {
      pageCount++;
      if (pageCount > maxPages) {
        break;
      }

      const response = await calendar.events.list({
        calendarId: calendarId.trim(),
        timeMin: now.toISOString(),
        timeMax: futureDate.toISOString(),
        singleEvents: true,
        orderBy: 'startTime',
        maxResults: 2500,
        showDeleted: false,
        pageToken: pageToken,
      });

      const events = response.data.items || [];
      allGoogleEvents = allGoogleEvents.concat(events);
      pageToken = response.data.nextPageToken || undefined;

      if (!pageToken) {
        break;
      }
    } while (pageToken);

    googleCount = allGoogleEvents.length;
    googleEvents = allGoogleEvents;
  } catch (error: any) {
    googleError = error.message || 'Unknown error fetching from Google Calendar';
  }

  // Calculate difference
  const difference = Math.abs(dbCount - googleCount);
  const hasDifference = difference > 0;
  const dbHasMore = dbCount > googleCount;
  const googleHasMore = googleCount > dbCount;

  // Get sample of events from database
  const dbEvents = await query<{ google_event_id: string; title: string; start_time: Date }>(
    'SELECT google_event_id, title, start_time FROM events ORDER BY start_time ASC LIMIT 20'
  );

  // Get sample of Google event IDs
  const googleEventIds = googleEvents.slice(0, 20).map((e: any) => ({
    id: e.id,
    title: e.summary || 'No title',
    startTime: e.start?.dateTime || e.start?.date,
  }));

  // Check for events in DB but not in Google
  const dbEventIds = new Set(dbEvents.map((e) => e.google_event_id));
  const googleEventIdSet = new Set(googleEvents.map((e: any) => e.id));
  
  const inDbNotInGoogle = dbEvents.filter((e) => e.google_event_id && !googleEventIdSet.has(e.google_event_id));
  const inGoogleNotInDb = googleEvents
    .filter((e: any) => e.id && !dbEventIds.has(e.id))
    .slice(0, 10)
    .map((e: any) => ({
      id: e.id,
      title: e.summary || 'No title',
      startTime: e.start?.dateTime || e.start?.date,
    }));

  return res.status(200).json({
    database: {
      count: dbCount,
      sample: dbEvents.map((e) => ({
        googleEventId: e.google_event_id,
        title: e.title,
        startTime: e.start_time,
      })),
    },
    googleCalendar: {
      count: googleCount,
      error: googleError,
      sample: googleEventIds,
    },
    comparison: {
      difference,
      hasDifference,
      dbHasMore,
      googleHasMore,
      status: hasDifference
        ? googleHasMore
          ? '⚠️ Google Calendar has more events - sync needed'
          : '⚠️ Database has more events - possible deleted events in Google'
        : '✅ Counts match',
    },
    discrepancies: {
      inDbNotInGoogle: inDbNotInGoogle.length > 0 ? inDbNotInGoogle.slice(0, 10) : [],
      inGoogleNotInDb: inGoogleNotInDb.length > 0 ? inGoogleNotInDb : [],
    },
    recommendations: hasDifference
      ? [
          googleHasMore
            ? 'Run calendar sync to update database with new events from Google Calendar'
            : 'Some events in database may have been deleted from Google Calendar',
          'Check sync logs for errors',
          'Verify GOOGLE_CALENDAR_ID is correct',
        ]
      : ['Counts match - no action needed'],
  });
}

// Diagnostic Handler
async function handleDiagnostic(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Get total events count
  const totalResult = await query<{ count: string }>('SELECT COUNT(*) as count FROM events');
  const total = parseInt(totalResult[0]?.count || '0');
  
  const allEventsCount = await query<{ count: string }>('SELECT COUNT(*) as count FROM events');
  const allEvents = parseInt(allEventsCount[0]?.count || '0');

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

  // Get recent sync info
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

  // Get skipped events count per user
  const skippedByUser = await query<{ user_id: string; skipped_count: string }>(`
    SELECT 
      user_id,
      COUNT(*) as skipped_count
    FROM user_skipped_events
    GROUP BY user_id
    ORDER BY skipped_count DESC
  `);

  // Get total skipped events count
  const totalSkipped = await query<{ count: string }>('SELECT COUNT(*) as count FROM user_skipped_events');
  const totalSkippedCount = parseInt(totalSkipped[0]?.count || '0');

  // Get events not skipped by any user
  const notSkipped = await query<{ count: string }>(`
    SELECT COUNT(*) as count
    FROM events e
    WHERE NOT EXISTS (
      SELECT 1 FROM user_skipped_events use WHERE use.event_id = e.id
    )
  `);
  const notSkippedCount = parseInt(notSkipped[0]?.count || '0');

  return res.status(200).json({
    totalEvents: total,
    allEventsNoFilters: allEvents,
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
    skippedEvents: {
      totalSkipped: totalSkippedCount,
      notSkipped: notSkippedCount,
      skippedByUser: skippedByUser.map(u => ({
        userId: u.user_id,
        skippedCount: parseInt(u.skipped_count || '0')
      })),
    },
    diagnostic: {
      message: 'If totalEvents is 163 but only 12 show, check if 151 events are marked as skipped',
      expectedBehavior: 'API should include all events by default unless includeSkipped=false',
      fixApplied: 'API now defaults to including skipped events (show all events)',
    },
    timestamp: new Date().toISOString(),
  });
}

