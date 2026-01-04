import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from '../utils/db';
import { setCorsHeaders, handleCorsPreflight } from '../utils/cors';
import { google } from 'googleapis';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Set CORS headers
  setCorsHeaders(req, res);

  // Handle CORS preflight
  if (handleCorsPreflight(req, res)) {
    return;
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    console.log('[compare-counts.ts] Starting comparison...');

    // Get database count
    const dbResult = await query<{ count: string }>('SELECT COUNT(*) as count FROM events');
    const dbCount = parseInt(dbResult[0]?.count || '0');
    console.log(`[compare-counts.ts] Database count: ${dbCount}`);

    // Get Google Calendar count
    let googleCount = 0;
    let googleError: string | null = null;
    let googleEvents: any[] = [];

    try {
      // Get service account credentials (same pattern as sync.ts)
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

      // Remove any whitespace/newlines from calendar ID
      calendarId = calendarId.trim();

      if (!serviceAccount.client_email || !serviceAccount.private_key) {
        googleError = 'Google Calendar service account missing required fields';
        throw new Error(googleError);
      }

      // Create auth client
      const auth = new google.auth.JWT({
        email: serviceAccount.client_email,
        key: serviceAccount.private_key,
        scopes: ['https://www.googleapis.com/auth/calendar.readonly'],
      });

      // Create calendar client
      const calendar = google.calendar({ version: 'v3', auth });

        // Get current time and 90 days in future
        const now = new Date();
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + 90);

        // Fetch all events with pagination
        let allGoogleEvents: any[] = [];
        let pageToken: string | undefined;
        let pageCount = 0;
        const maxPages = 100;

        do {
          pageCount++;
          if (pageCount > maxPages) {
            console.warn(`[compare-counts.ts] Reached max page limit (${maxPages})`);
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

          console.log(`[compare-counts.ts] Google Calendar page ${pageCount}: ${events.length} events, total so far: ${allGoogleEvents.length}`);

          if (!pageToken) {
            break;
          }
        } while (pageToken);

        googleCount = allGoogleEvents.length;
        googleEvents = allGoogleEvents;
        console.log(`[compare-counts.ts] Google Calendar total: ${googleCount}`);
      }
    } catch (error: any) {
      googleError = error.message || 'Unknown error fetching from Google Calendar';
      console.error('[compare-counts.ts] Google Calendar error:', googleError);
    }

    // Calculate difference
    const difference = Math.abs(dbCount - googleCount);
    const hasDifference = difference > 0;
    const dbHasMore = dbCount > googleCount;
    const googleHasMore = googleCount > dbCount;

    // Get sample of events from database for comparison
    const dbEvents = await query<{ google_event_id: string; title: string; start_time: Date }>(
      'SELECT google_event_id, title, start_time FROM events ORDER BY start_time ASC LIMIT 20'
    );

    // Get sample of Google event IDs
    const googleEventIds = googleEvents.slice(0, 20).map((e: any) => ({
      id: e.id,
      title: e.summary || 'No title',
      startTime: e.start?.dateTime || e.start?.date,
    }));

    // Check for events in DB but not in Google (might be deleted)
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

    const result = {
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
    };

    console.log(`[compare-counts.ts] Comparison complete: DB=${dbCount}, Google=${googleCount}, Difference=${difference}`);

    return res.status(200).json(result);
  } catch (error: any) {
    console.error('[compare-counts.ts] Error:', error);
    return res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    });
  }
}

