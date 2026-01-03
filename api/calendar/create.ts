import type { VercelRequest, VercelResponse } from '@vercel/node';
import { google } from 'googleapis';
import { queryOne } from '../utils/db';
import { setCorsHeaders, handleCorsPreflight } from '../utils/cors';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../utils/auth';
import { determineStripZone, geocodeLocation } from '../utils/location';

interface CreateEventRequest {
  title: string;
  location?: string;
  startTime: string; // ISO 8601 string
  endTime: string; // ISO 8601 string
  description?: string;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Set CORS headers
  setCorsHeaders(req, res);

  // Handle CORS preflight
  if (handleCorsPreflight(req, res)) {
    return;
  }

  // Only allow POST - this endpoint only creates events, never deletes them
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Only POST is supported for creating events.' });
  }

  try {
    // Verify authentication
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const token = authHeader.substring(7);
    jwt.verify(token, getJwtSecret()) as { userId: string }; // Verify auth but don't need decoded value

    // Validate request body
    const { title, location, startTime, endTime, description } = req.body as CreateEventRequest;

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

    // Authenticate with Google (need write permissions)
    const auth = new google.auth.JWT(
      serviceAccount.client_email,
      undefined,
      serviceAccount.private_key,
      ['https://www.googleapis.com/auth/calendar'] // Full calendar access for writing
    );

    const calendar = google.calendar({ version: 'v3', auth });

    // Determine strip zone and geocode location
    const stripZone = determineStripZone(location || '');
    const geocodeResult = await geocodeLocation(location || '');
    const lat = geocodeResult?.lat || 36.1147; // Default to Las Vegas Strip center
    const lng = geocodeResult?.lng || -115.1728;

    // Create event in Google Calendar
    const googleEvent = {
      summary: title,
      location: location || '',
      description: description || '',
      start: {
        dateTime: startDate.toISOString(),
        timeZone: 'America/Los_Angeles', // Las Vegas timezone
      },
      end: {
        dateTime: endDate.toISOString(),
        timeZone: 'America/Los_Angeles',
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
      console.error('Google Calendar API error:', googleError);
      const statusCode = googleError?.response?.status;

      if (statusCode === 403) {
        return res.status(500).json({ 
          error: 'Permission denied. Service account needs write access to the calendar.',
          details: {
            calendarId: calendarId,
            serviceAccountEmail: serviceAccount.client_email,
            suggestion: 'Share the calendar with ' + serviceAccount.client_email + ' with "Make changes to events" permission.'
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
      // If database insert fails, we should ideally delete the Google Calendar event
      // But for now, we'll just log the error
      console.error('Failed to store event in database after creating in Google Calendar');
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
        startTime: startDate.toISOString(),
        endTime: endDate.toISOString(),
        description: description || '',
        zone: stripZone,
        lat: parseFloat(lat.toString()),
        lng: parseFloat(lng.toString()),
      },
      googleCalendarUrl: createdEvent.htmlLink,
    });
  } catch (error: any) {
    console.error('Create event error:', error);
    
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    return res.status(500).json({ 
      error: 'Failed to create event',
      details: error?.message || String(error)
    });
  }
}

