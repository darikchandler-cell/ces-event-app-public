import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from '../utils/db';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../utils/auth';
import { setCorsHeaders, handleCorsPreflight } from '../utils/cors';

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
    let decoded: { userId: string };
    
    try {
      decoded = jwt.verify(token, getJwtSecret()) as { userId: string };
    } catch (jwtError: any) {
      console.error('[events.ts] JWT verification failed:', jwtError.message);
      // Return 401 for JWT errors, not 500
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
    console.log(`[events.ts] DIAGNOSTIC: User ${decoded.userId} has ${skippedEventIds.length} skipped events`);
    console.log(`[events.ts] DIAGNOSTIC: Skipped event IDs (first 5): ${skippedEventIds.slice(0, 5).join(', ')}`);
    
    // #region agent log
    fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'calendar/events.ts:35',message:'Skipped events check',data:{userId:decoded.userId,skippedCount:skippedEventIds.length,skippedIds:skippedEventIds.slice(0,10)},timestamp:Date.now(),sessionId:'debug-session',runId:'initial',hypothesisId:'A'})}).catch(()=>{});
    // #endregion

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

    // CRITICAL FIX: Default to including skipped events (show all events by default)
    // Only filter out skipped events if explicitly requested via includeSkipped=false
    // This ensures all 163 events are visible by default
    const includeSkippedParam = req.query.includeSkipped;
    // Explicitly check: undefined, 'true', or any truthy value = include skipped events
    // Only 'false' (as string) = exclude skipped events
    const includeSkippedParamValue = Array.isArray(includeSkippedParam) ? includeSkippedParam[0] : includeSkippedParam;
    const includeSkipped = includeSkippedParamValue === undefined || includeSkippedParamValue === 'true';
    const excludeSkipped = includeSkippedParamValue === 'false';
    
    console.log(`[events.ts] ========== CRITICAL FIX LOG ==========`);
    console.log(`[events.ts] includeSkippedParam="${includeSkippedParam}" (type: ${typeof includeSkippedParam})`);
    console.log(`[events.ts] includeSkipped=${includeSkipped}, excludeSkipped=${excludeSkipped}`);
    console.log(`[events.ts] User has ${skippedEventIds.length} skipped events`);
    console.log(`[events.ts] ======================================`);
    
    // ONLY add the filter if explicitly excluding skipped events
    if (skippedEventIds.length > 0 && excludeSkipped) {
      filters.push(`id != ALL($${paramCount}::uuid[])`);
      params.push(skippedEventIds);
      paramCount++;
      console.log(`[events.ts] ⚠️ FILTERING OUT ${skippedEventIds.length} skipped events (explicitly requested via includeSkipped=false)`);
    } else {
      // Default behavior: include all events (including skipped ones)
      console.log(`[events.ts] ✅ INCLUDING ALL EVENTS (default behavior - showing all ${skippedEventIds.length > 0 ? skippedEventIds.length + ' skipped + ' : ''}events)`);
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
      // #region agent log
      fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'calendar/events.ts:77',message:'Search input check',data:{searchLength:req.query.search?.length,searchType:typeof req.query.search},timestamp:Date.now(),sessionId:'debug-session',runId:'post-fix',hypothesisId:'B'})}).catch(()=>{});
      // #endregion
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
    // CRITICAL: Always default to 500 to ensure all events are returned
    // Only use a smaller limit if explicitly requested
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
    
    // CRITICAL: Log the limit being used to debug the 12 events issue
    console.log(`[events.ts] ========== PAGINATION DEBUG ==========`);
    console.log(`[events.ts] Request query params: ${JSON.stringify(req.query)}`);
    console.log(`[events.ts] limitRaw from query: ${req.query.limit} (type: ${typeof req.query.limit})`);
    console.log(`[events.ts] Parsed limit: ${limit}, page: ${page}, offset: ${offset}`);
    
    // CRITICAL: Warn if limit is unexpectedly low (might indicate a bug)
    if (limit < 100 && !req.query.limit) {
      console.warn(`[events.ts] ⚠️ WARNING: Limit is ${limit} but no limit was provided in query. This might indicate a bug. Default should be 500.`);
    }
    if (limit === 12) {
      console.error(`[events.ts] ❌ ERROR: Limit is 12! This is the bug causing only 12 events to be returned. Expected 500.`);
    }
    console.log(`[events.ts] =======================================`);

    const whereClause = filters.length > 0 ? `WHERE ${filters.join(' AND ')}` : '';
    
    // Get total count for pagination (using same params as main query)
    const countQuery = `SELECT COUNT(*) as total FROM events ${whereClause}`;
    const countResult = await query<{ total: string }>(countQuery, params);
    const total = parseInt(countResult[0]?.total || '0');
    console.log(`[events.ts] Query filters: ${filters.length > 0 ? filters.join(', ') : 'none'}, Total events matching: ${total}`);
    
    // Get total events in database (no filters) for comparison
    const dbTotalResult = await query<{ count: string }>('SELECT COUNT(*) as count FROM events');
    const dbTotal = parseInt(dbTotalResult[0]?.count || '0');
    
    // Calculate how many events are being filtered out
    const filteredOut = dbTotal - total;
    console.log(`[events.ts] ========== CRITICAL DIAGNOSTIC ==========`);
    console.log(`[events.ts] Total events in database: ${dbTotal}`);
    console.log(`[events.ts] Events matching filters: ${total}`);
    console.log(`[events.ts] Events filtered out: ${filteredOut}`);
    console.log(`[events.ts] Skipped events count: ${skippedEventIds.length}`);
    console.log(`[events.ts] includeSkipped param: "${includeSkippedParam}" (undefined means include by default)`);
    console.log(`[events.ts] Will include skipped: ${includeSkipped}`);
    console.log(`[events.ts] Will exclude skipped: ${excludeSkipped}`);
    console.log(`[events.ts] Filters applied: ${filters.length > 0 ? filters.join(', ') : 'NONE (showing all events)'}`);
    console.log(`[events.ts] Query params: ${JSON.stringify(req.query)}`);
    console.log(`[events.ts] ==========================================`);
    if (filteredOut > 0 && filteredOut === skippedEventIds.length) {
      console.log(`[events.ts] ⚠️  WARNING: ${filteredOut} events filtered out matches ${skippedEventIds.length} skipped events - skipped filter is active!`);
    } else if (filteredOut === 0 && skippedEventIds.length > 0) {
      console.log(`[events.ts] ✅ SUCCESS: All events included despite ${skippedEventIds.length} skipped events`);
    }
    
    // #region agent log
    fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'calendar/events.ts:132',message:'Events query - database and filter counts',data:{totalInDatabase:dbTotal,totalMatchingFilters:total,filteredOut,skippedCount:skippedEventIds.length,filtersApplied:filters.length,queryParams:Object.keys(req.query),limit,offset,page,includeSkipped},timestamp:Date.now(),sessionId:'debug-session',runId:'initial',hypothesisId:'A'})}).catch(()=>{});
    // #endregion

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
    console.log(`[events.ts] Returning ${events.length} events (limit: ${limit}, offset: ${offset}, total: ${total}, totalPages: ${totalPages})`);
    console.log(`[events.ts] DIAGNOSTIC: Query executed - events returned: ${events.length}, total matching: ${total}, page: ${page}, totalPages: ${totalPages}, hasMore: ${hasMore}`);
    
    // CRITICAL: Warn if we're returning fewer events than expected
    if (events.length < 100 && total > 100) {
      console.error(`[events.ts] ❌ CRITICAL WARNING: Only returning ${events.length} events but total is ${total}!`);
      console.error(`[events.ts] This suggests pagination or limit issue. Limit=${limit}, Page=${page}, Offset=${offset}`);
    }
    if (events.length === 12 && total > 12) {
      console.error(`[events.ts] ❌ CRITICAL: Only 12 events returned! This is the bug. Limit=${limit}, Total=${total}`);
      console.error(`[events.ts] Query params: ${JSON.stringify(req.query)}`);
      console.error(`[events.ts] Where clause: ${whereClause}`);
      console.error(`[events.ts] Query string: ${queryString.substring(0, 200)}...`);
    }
    
    // #region agent log
    fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'calendar/events.ts:156',message:'Events query executed',data:{eventsReturned:events.length,totalInDatabase:dbTotal,totalMatchingFilters:total,filtersApplied:filters.length,queryParams:Object.keys(req.query),limit,offset,page,totalPages,hasMore,whereClause:whereClause.substring(0,100)},timestamp:Date.now(),sessionId:'debug-session',runId:'initial',hypothesisId:'D'})}).catch(()=>{});
    // #endregion
    
    // #region agent log
    fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'calendar/events.ts:159',message:'Events query response payload',data:{responseEventsCount:events.length,responseTotal:total,responsePage:page,responseLimit:limit,responseTotalPages:totalPages,responseHasMore:hasMore,firstEventId:events[0]?.id,lastEventId:events[events.length-1]?.id},timestamp:Date.now(),sessionId:'debug-session',runId:'initial',hypothesisId:'D'})}).catch(()=>{});
    // #endregion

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
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasMore: total > offset + events.length, // Indicate if there are more events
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
    console.error('Get events error:', error);
    console.error('Error stack:', error?.stack);
    console.error('Error message:', error?.message);
    console.error('Error name:', error?.name);
    
    // Provide more detailed error information
    const errorMessage = error?.message || 'Unknown error';
    const errorDetails = {
      message: errorMessage,
      name: error?.name,
      code: error?.code,
      ...(error?.response && { response: error.response }),
    };
    
    return res.status(500).json({ 
      error: 'Internal server error',
      details: errorMessage,
      ...(process.env.NODE_ENV === 'development' && { fullError: errorDetails })
    });
  }
}

