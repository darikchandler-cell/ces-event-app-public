import type { VercelRequest, VercelResponse } from '@vercel/node';
import { google } from 'googleapis';
import { query, queryOne } from '../utils/db';
import { determineStripZone } from '../utils/location';
import { setCorsHeaders, handleCorsPreflight } from '../utils/cors';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Set CORS headers for all requests
  setCorsHeaders(req, res);

  // Handle CORS preflight
  if (handleCorsPreflight(req, res)) {
    return;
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
    } catch {
      return res.status(500).json({ error: 'Invalid Google Calendar service account configuration' });
    }
    let calendarId = process.env.GOOGLE_CALENDAR_ID;
    const originalCalendarId = calendarId;
    
    // Remove any whitespace/newlines from calendar ID
    if (calendarId) {
      calendarId = calendarId.trim();
    }

    // Log for debugging
    if (originalCalendarId !== calendarId) {
      console.log('Calendar ID had whitespace - trimmed:', {
        original: `"${originalCalendarId}"`,
        trimmed: `"${calendarId}"`,
        originalLength: originalCalendarId?.length || 0,
        trimmedLength: calendarId?.length || 0,
      });
    }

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
    // Extend to 180 days to capture all CES events (hundreds of events)
    // Increased from 90 to 180 days to ensure we capture all events
    futureDate.setDate(futureDate.getDate() + 180); // Get events for next 180 days

    console.log(`[sync.ts] Starting sync: timeMin=${now.toISOString()}, timeMax=${futureDate.toISOString()}`);

    // Fetch all events with pagination support
    let allEvents: any[] = [];
    let pageToken: string | undefined = undefined;
    let pageCount = 0;
    const maxPages = 100; // Safety limit to prevent infinite loops

    try {
      do {
        pageCount++;
        if (pageCount > maxPages) {
          console.error(`[sync.ts] Reached maximum page limit (${maxPages}), stopping pagination`);
          break;
        }

        // Fetch events with all fields (default behavior includes description)
        // Using showDeleted: false to exclude deleted events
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

        console.log(`[sync.ts] Page ${pageCount}: fetched ${events.length} events, total so far: ${allEvents.length}, hasNextPage: ${!!pageToken}`);

        // If no nextPageToken, we've fetched all events
        if (!pageToken) {
          break;
        }
      } while (pageToken);

      console.log(`[sync.ts] Completed fetching: ${allEvents.length} total events from Google Calendar across ${pageCount} page(s)`);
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
            calendarId: calendarId.trim(), // Show trimmed version in error
            calendarIdLength: calendarId?.length || 0,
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

    const events = allEvents;
    console.log(`[sync.ts] Processing ${events.length} events from Google Calendar`);
    console.log(`[sync.ts] DIAGNOSTIC: Time range: ${now.toISOString()} to ${futureDate.toISOString()}`);
    
    // #region agent log
    fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'calendar/sync.ts:145',message:'Google Calendar API response',data:{totalEventsFromGoogle:events.length,timeMin:now.toISOString(),timeMax:futureDate.toISOString(),pagesFetched:pageCount},timestamp:Date.now(),sessionId:'debug-session',runId:'initial',hypothesisId:'A'})}).catch(()=>{});
    // #endregion
    let synced = 0;
    let updated = 0;
    let errors = 0;
    let skippedNoId = 0;
    let skippedNoSummary = 0;
    let skippedNoDates = 0;

    // Optimize: Fetch all existing events in one query instead of per-event queries
    const validEventIds = events
      .filter(e => e.id && (e.summary || e.title))
      .map(e => e.id)
      .filter(Boolean);
    
    console.log(`[sync.ts] Fetching existing events for ${validEventIds.length} valid event IDs`);
    const existingEventsMap = new Map<string, string>(); // google_event_id -> db_id
    
    if (validEventIds.length > 0) {
      // Fetch all existing events in batches to avoid query size limits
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
    
    console.log(`[sync.ts] Found ${existingEventsMap.size} existing events in database`);

    // Process events - now we can skip the per-event existence check
    // Process in smaller batches to avoid timeout and provide progress updates
    const PROCESS_BATCH_SIZE = 25;
    let processedCount = 0;
    
    for (let i = 0; i < events.length; i += PROCESS_BATCH_SIZE) {
      const batch = events.slice(i, i + PROCESS_BATCH_SIZE);
      const batchNum = Math.floor(i / PROCESS_BATCH_SIZE) + 1;
      const totalBatches = Math.ceil(events.length / PROCESS_BATCH_SIZE);
      
      console.log(`[sync.ts] Processing batch ${batchNum}/${totalBatches} (events ${i + 1}-${Math.min(i + PROCESS_BATCH_SIZE, events.length)} of ${events.length})`);
      
      for (const event of batch) {
        try {
          processedCount++;
          
          if (!event.id) {
            skippedNoId++;
            continue;
          }
          // Allow events without summary - use a default title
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

          // Determine strip zone from location
          const stripZone = determineStripZone(event.location || '');

          // Skip geocoding during sync to avoid timeout - use default coordinates
          // Geocoding can be done later in a background job or on-demand
          // This ensures sync completes quickly and all events are stored
          const lat = 36.1147; // Default to Las Vegas Strip center
          const lng = -115.1728;

          // Check if event already exists (from our pre-fetched map)
          const existingId = existingEventsMap.get(event.id);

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

          if (existingId) {
            // Update existing event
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
          // Insert new event - use ON CONFLICT to handle duplicate google_event_id gracefully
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
            // If insert fails, try to update instead (in case event was added between our check and insert)
            if (insertError?.message?.includes('duplicate') || insertError?.code === '23505') {
              console.warn(`Event ${event.id} already exists, updating instead`);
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
        console.error(`Error details:`, {
          message: error?.message,
          code: error?.code,
          name: error?.name,
          constraint: error?.constraint,
          detail: error?.detail,
          stack: error?.stack?.substring(0, 200),
        });
        errors++;
      }
      }
      
      // Log progress after each batch
      console.log(`[sync.ts] Batch ${batchNum} complete: synced=${synced}, updated=${updated}, errors=${errors}, processed=${processedCount}/${events.length}`);
    }

    console.log(`[sync.ts] Sync processing complete: synced=${synced}, updated=${updated}, errors=${errors}, skipped (noId=${skippedNoId}, noSummary=${skippedNoSummary}, noDates=${skippedNoDates})`);
    
    // #region agent log
    fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'calendar/sync.ts:240',message:'Sync completion summary',data:{totalFromGoogle:events.length,synced,updated,errors,skippedNoId,skippedNoSummary,skippedNoDates,totalProcessed:synced+updated+errors+skippedNoId+skippedNoSummary+skippedNoDates},timestamp:Date.now(),sessionId:'debug-session',runId:'initial',hypothesisId:'A'})}).catch(()=>{});
    // #endregion

    // Check total events in database after sync
    const dbTotalResult = await query<{ count: string }>('SELECT COUNT(*) as count FROM events');
    const dbTotal = parseInt(dbTotalResult[0]?.count || '0');
    const totalProcessed = synced + updated + errors + skippedNoId + skippedNoSummary + skippedNoDates;
    console.log(`[sync.ts] DIAGNOSTIC: After sync - Database total: ${dbTotal}, Synced: ${synced}, Updated: ${updated}, Errors: ${errors}`);
    console.log(`[sync.ts] DIAGNOSTIC: Skipped - no ID: ${skippedNoId}, no summary: ${skippedNoSummary}, no dates: ${skippedNoDates}`);
    console.log(`[sync.ts] DIAGNOSTIC: Expected ${events.length} events from Google, processed ${totalProcessed} events`);
    console.log(`[sync.ts] DIAGNOSTIC: Processing breakdown - synced: ${synced}, updated: ${updated}, errors: ${errors}, skipped: ${skippedNoId + skippedNoSummary + skippedNoDates}`);
    
    // Verify all events were accounted for
    if (totalProcessed !== events.length) {
      console.warn(`[sync.ts] WARNING: Processed ${totalProcessed} events but expected ${events.length} from Google Calendar. Missing ${events.length - totalProcessed} events.`);
    }
    
    // #region agent log
    fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'calendar/sync.ts:247',message:'Database total after sync',data:{totalEventsInDb:dbTotal},timestamp:Date.now(),sessionId:'debug-session',runId:'initial',hypothesisId:'C'})}).catch(()=>{});
    // #endregion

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

