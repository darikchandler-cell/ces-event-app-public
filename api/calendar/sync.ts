import type { VercelRequest, VercelResponse } from '@vercel/node';
import { google } from 'googleapis';
import { query, queryOne } from '../utils/db';
import { format } from 'date-fns';

interface GoogleEvent {
  id: string;
  summary: string;
  location?: string;
  start: { dateTime?: string; date?: string };
  end: { dateTime?: string; date?: string };
  description?: string;
}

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

  // Allow GET for cron jobs, POST for manual sync
  if (req.method !== 'POST' && req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Verify cron secret for GET requests (from Vercel cron or external cron)
  if (req.method === 'GET') {
    // Vercel cron jobs send a special header
    const isVercelCron = req.headers['x-vercel-cron'] === '1';
    const cronSecret = req.headers['x-vercel-cron-secret'] || req.query.secret;
    const expectedSecret = process.env.CRON_SECRET;
    
    // If CRON_SECRET is set, require it (unless it's a Vercel cron)
    if (expectedSecret && !isVercelCron && cronSecret !== expectedSecret) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
  }

  try {
    // Get service account credentials
    let serviceAccount: { client_email?: string; private_key?: string } = {};
    try {
      const serviceAccountStr = process.env.GOOGLE_CALENDAR_SERVICE_ACCOUNT;
      if (serviceAccountStr) {
        serviceAccount = JSON.parse(serviceAccountStr);
      }
    } catch (error) {
      return res.status(500).json({ error: 'Invalid Google Calendar service account configuration' });
    }
    const calendarId = process.env.GOOGLE_CALENDAR_ID;

    if (!serviceAccount.client_email || !calendarId) {
      console.error('Calendar sync config check:', {
        hasClientEmail: !!serviceAccount.client_email,
        hasCalendarId: !!calendarId,
        calendarIdLength: calendarId?.length || 0,
      });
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
    // Extend to 90 days to capture all CES events (hundreds of events)
    futureDate.setDate(futureDate.getDate() + 90); // Get events for next 90 days

    let response;
    try {
      // Fetch events with all fields (default behavior includes description)
      // Using showDeleted: false to exclude deleted events
      response = await calendar.events.list({
        calendarId: calendarId,
        timeMin: now.toISOString(),
        timeMax: futureDate.toISOString(),
        singleEvents: true,
        orderBy: 'startTime',
        maxResults: 2500,
        showDeleted: false,
        // Note: By default, events.list() returns all fields including description
        // No need to specify fields parameter - it returns everything by default
      });
    } catch (googleError: any) {
      console.error('Google Calendar API error:', googleError);
      const errorMsg = googleError?.message || String(googleError);
      const errorCode = googleError?.code;
      const statusCode = googleError?.response?.status;
      
      // Log detailed error information
      if (googleError?.response?.data) {
        console.error('Google API error details:', JSON.stringify(googleError.response.data, null, 2));
      }
      
      if (errorMsg.includes('not found') || errorMsg.includes('404') || statusCode === 404 || errorCode === 404) {
        return res.status(500).json({ 
          error: 'Calendar not found. Please check the calendar ID.',
          details: {
            calendarId: calendarId,
            serviceAccountEmail: serviceAccount.client_email,
            message: errorMsg,
            code: errorCode,
            status: statusCode,
            suggestion: 'Verify the calendar is shared with the service account and the calendar ID is correct.'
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
            suggestion: 'Share the calendar with ' + serviceAccount.client_email + ' with "See all event details" permission.'
          }
        });
      }
      throw googleError;
    }

    const events = response.data.items || [];
    let synced = 0;
    let updated = 0;
    let errors = 0;

    for (const event of events) {
      try {
        if (!event.id || !event.summary) continue;

        const startTime = event.start?.dateTime || event.start?.date;
        const endTime = event.end?.dateTime || event.end?.date;

        if (!startTime || !endTime) continue;

        // Determine strip zone from location
        const stripZone = determineStripZone(event.location || '');

        // Geocode location (simplified - you'll want to use Google Geocoding API)
        const geocodeResult = await geocodeLocation(event.location || '');
        const lat = geocodeResult?.lat || 36.1147; // Default to Las Vegas Strip center
        const lng = geocodeResult?.lng || -115.1728;

        // Check if event already exists
        const existing = await queryOne<{ id: string }>(
          'SELECT id FROM events WHERE google_event_id = $1',
          [event.id]
        );

        // Validate dates
        const startDate = new Date(startTime);
        const endDate = new Date(endTime);
        
        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
          console.error(`Invalid dates for event ${event.id}`);
          errors++;
          continue;
        }

        // Extract description - handle both plain text and HTML descriptions
        // Google Calendar API returns description as-is (may contain HTML)
        const description = event.description 
          ? String(event.description).trim() 
          : '';
        
        // Log if description is missing for debugging (only for first few events to avoid spam)
        if (!description && synced + updated < 3) {
          console.log(`Event ${event.id} (${event.summary}) has no description`);
        }

        if (existing) {
          // Update existing event
          await query(
            `UPDATE events 
             SET title = $1, location = $2, address = $3, start_time = $4, end_time = $5, 
                 description = $6, strip_zone = $7, lat = $8, lng = $9, updated_at = NOW()
             WHERE id = $10`,
            [
              event.summary || 'Untitled Event',
              event.location || '',
              event.location || '',
              startDate,
              endDate,
              description,
              stripZone,
              lat,
              lng,
              existing.id,
            ]
          );
          updated++;
        } else {
          // Insert new event
          await query(
            `INSERT INTO events 
             (google_event_id, title, location, address, start_time, end_time, description, strip_zone, lat, lng)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
            [
              event.id,
              event.summary || 'Untitled Event',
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
        }
      } catch (error) {
        console.error(`Error syncing event ${event.id}:`, error);
        errors++;
      }
    }

    return res.status(200).json({
      success: true,
      synced,
      updated,
      errors,
      total: events.length,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Calendar sync error:', error);
    console.error('Error stack:', error?.stack);
    console.error('Error name:', error?.name);
    console.error('Error code:', error?.code);
    const errorMessage = error?.message || String(error);
    
    // Log full error details for debugging
    if (error?.response) {
      console.error('Google API response error:', error.response.data);
      console.error('Google API status:', error.response.status);
      console.error('Google API headers:', error.response.headers);
    }
    
    // Return more specific error messages
    if (errorMessage.includes('Invalid Google Calendar service account') || errorMessage.includes('service account')) {
      return res.status(500).json({ error: 'Google Calendar service account not configured properly' });
    }
    if (errorMessage.includes('calendar') && errorMessage.includes('not found')) {
      return res.status(500).json({ error: 'Google Calendar not found. Please check the calendar ID.' });
    }
    if (errorMessage.includes('permission') || errorMessage.includes('access') || errorMessage.includes('403')) {
      return res.status(500).json({ error: 'Permission denied. Service account needs access to the calendar.' });
    }
    if (errorMessage.includes('authentication') || errorMessage.includes('credentials') || errorMessage.includes('401')) {
      return res.status(500).json({ error: 'Google Calendar authentication failed. Check service account credentials.' });
    }
    
    return res.status(500).json({ 
      error: 'Failed to sync calendar',
      details: errorMessage,
      code: error?.code,
      name: error?.name
    });
  }
}

function determineStripZone(location: string): string {
  if (!location) return 'off-strip';

  const locationLower = location.toLowerCase();

  // North Strip landmarks
  if (
    locationLower.includes('wynn') ||
    locationLower.includes('encore') ||
    locationLower.includes('venetian') ||
    locationLower.includes('palazzo') ||
    locationLower.includes('treasure island')
  ) {
    return 'north';
  }

  // Central Strip landmarks
  if (
    locationLower.includes('caesars') ||
    locationLower.includes('bellagio') ||
    locationLower.includes('aria') ||
    locationLower.includes('cosmopolitan') ||
    locationLower.includes('paris') ||
    locationLower.includes('planet hollywood')
  ) {
    return 'central';
  }

  // South Strip landmarks
  if (
    locationLower.includes('mgm') ||
    locationLower.includes('mandalay') ||
    locationLower.includes('luxor') ||
    locationLower.includes('excalibur') ||
    locationLower.includes('tropicana')
  ) {
    return 'south';
  }

  // Convention Center area
  if (
    locationLower.includes('convention center') ||
    locationLower.includes('convention') ||
    locationLower.includes('lvcc') ||
    locationLower.includes('sands expo') ||
    locationLower.includes('westgate') ||
    locationLower.includes('sahara')
  ) {
    return 'convention';
  }

  // Downtown/Fremont area
  if (
    locationLower.includes('downtown') ||
    locationLower.includes('fremont') ||
    locationLower.includes('fremont street') ||
    locationLower.includes('arts district') ||
    locationLower.includes('container park')
  ) {
    return 'downtown';
  }

  // Airport area
  if (
    locationLower.includes('airport') ||
    locationLower.includes('mccarran') ||
    locationLower.includes('harry reid') ||
    locationLower.includes('south point') ||
    locationLower.includes('southpoint')
  ) {
    return 'airport';
  }

  // Check coordinates if available (you can enhance this)
  return 'off-strip';
}

async function geocodeLocation(location: string): Promise<{ lat: number; lng: number }> {
  // Default to Las Vegas Strip center if geocoding fails
  const defaultCoords = { lat: 36.1147, lng: -115.1728 };

  if (!location) return defaultCoords;

  try {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.GOOGLE_GEOCODING_API_KEY || '';
    
    if (!apiKey) {
      console.warn('Google Maps API key not configured, using default coordinates');
      return defaultCoords;
    }

    // Use Google Geocoding API
    const { Client } = require('@googlemaps/google-maps-services-js');
    const client = new Client({});

    const response = await client.geocode({
      params: {
        address: location,
        key: apiKey,
      },
    });

    if (response.data.results && response.data.results.length > 0) {
      const result = response.data.results[0];
      if (result.geometry && result.geometry.location) {
        return {
          lat: result.geometry.location.lat,
          lng: result.geometry.location.lng,
        };
      }
    }

    console.warn(`Geocoding failed for location: ${location}, using default coordinates`);
    return defaultCoords;
  } catch (error) {
    console.error('Geocoding error:', error);
    return defaultCoords;
  }
}

