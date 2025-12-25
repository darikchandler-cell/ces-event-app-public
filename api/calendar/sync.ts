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
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Get service account credentials
    let serviceAccount = {};
    try {
      const serviceAccountStr = process.env.GOOGLE_CALENDAR_SERVICE_ACCOUNT;
      if (serviceAccountStr) {
        serviceAccount = JSON.parse(serviceAccountStr);
      }
    } catch (error) {
      return res.status(500).json({ error: 'Invalid Google Calendar service account configuration' });
    }
    const calendarId = process.env.GOOGLE_CALENDAR_ID;

    if (!serviceAccount || typeof serviceAccount !== 'object' || !('client_email' in serviceAccount) || !calendarId) {
      return res.status(500).json({ error: 'Google Calendar not configured' });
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
    futureDate.setDate(futureDate.getDate() + 30); // Get events for next 30 days

    const response = await calendar.events.list({
      calendarId: calendarId,
      timeMin: now.toISOString(),
      timeMax: futureDate.toISOString(),
      singleEvents: true,
      orderBy: 'startTime',
      maxResults: 2500,
    });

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
              event.description || '',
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
              event.description || '',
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
  } catch (error) {
    console.error('Calendar sync error:', error);
    return res.status(500).json({ error: 'Failed to sync calendar' });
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

  // Check coordinates if available (you can enhance this)
  return 'off-strip';
}

async function geocodeLocation(location: string): Promise<{ lat: number; lng: number }> {
  // Default to Las Vegas Strip center if geocoding fails
  const defaultCoords = { lat: 36.1147, lng: -115.1728 };

  if (!location) return defaultCoords;

  try {
    // Use Google Geocoding API (you'll need to add this)
    // For now, return default coordinates
    // TODO: Implement Google Geocoding API call
    return defaultCoords;
  } catch (error) {
    console.error('Geocoding error:', error);
    return defaultCoords;
  }
}

