import type { VercelRequest, VercelResponse } from '@vercel/node';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../utils/auth';
import { setCorsHeaders, handleCorsPreflight } from '../utils/cors';
import { query } from '../utils/db';

// Store active SSE connections (in-memory, will be per-instance in serverless)
// In production with multiple instances, consider using Redis or similar
const activeConnections = new Map<string, {
  res: VercelResponse;
  userId: string;
  lastEventId: number;
  connectedAt: Date;
}>();

// Cleanup interval to remove stale connections
setInterval(() => {
  const now = Date.now();
  for (const [connectionId, conn] of activeConnections.entries()) {
    // Remove connections older than 1 hour
    if (now - conn.connectedAt.getTime() > 60 * 60 * 1000) {
      try {
        conn.res.end();
      } catch (e) {
        // Connection already closed
      }
      activeConnections.delete(connectionId);
    }
  }
}, 5 * 60 * 1000); // Check every 5 minutes

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Set CORS headers for SSE
  setCorsHeaders(req, res);

  // Handle CORS preflight
  if (handleCorsPreflight(req, res)) {
    return;
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed. Only GET is supported for SSE.' });
  }

  // Verify authentication - support both header and query parameter
  // EventSource doesn't support custom headers, so we allow token in query as fallback
  let token: string | null = null;
  
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  } else if (req.query.token && typeof req.query.token === 'string') {
    token = req.query.token;
  }

  if (!token) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  let decoded: { userId: string };
  
  try {
    decoded = jwt.verify(token, getJwtSecret()) as { userId: string };
  } catch (jwtError: any) {
    return res.status(401).json({ 
      error: 'Invalid or expired token',
      details: jwtError.message === 'jwt malformed' ? 'Token format is invalid' : jwtError.message
    });
  }

  const userId = decoded.userId;
  const connectionId = `${userId}-${Date.now()}-${Math.random()}`;
  const lastEventId = req.headers['last-event-id'] 
    ? parseInt(String(req.headers['last-event-id']), 10) 
    : 0;

  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering

  // Store connection
  activeConnections.set(connectionId, {
    res,
    userId,
    lastEventId,
    connectedAt: new Date(),
  });

  console.log(`[SSE] Client connected: ${connectionId} (user: ${userId})`);

  // Send initial connection message
  try {
    res.write(`: Connected\n\n`);
    res.write(`id: ${Date.now()}\n`);
    res.write(`event: connected\n`);
    res.write(`data: ${JSON.stringify({ message: 'Connected to event stream', userId })}\n\n`);
  } catch (e) {
    // Client disconnected immediately
    activeConnections.delete(connectionId);
    return;
  }

  // Send keepalive every 30 seconds
  const keepaliveInterval = setInterval(() => {
    try {
      res.write(`: keepalive\n\n`);
    } catch (e) {
      // Connection closed
      clearInterval(keepaliveInterval);
      activeConnections.delete(connectionId);
    }
  }, 30000);

  // Poll for new changes every 5 seconds
  const pollInterval = setInterval(async () => {
    try {
      // Get unprocessed changes since last event ID
      const changes = await query<{
        id: string;
        event_id: string;
        table_name: string;
        change_type: string;
        changed_at: Date;
        metadata: any;
      }>(
        `SELECT id, event_id, table_name, change_type, changed_at, metadata
         FROM event_changes
         WHERE processed = false
           AND changed_at > NOW() - INTERVAL '1 hour'
         ORDER BY changed_at ASC
         LIMIT 50`
      );

      if (changes.length > 0) {
        // Get event details for changes
        for (const change of changes) {
          try {
            let eventData = null;
            
            // Fetch event details if not deleted
            if (change.change_type !== 'delete') {
              const eventQuery = change.table_name === 'events_calendar2'
                ? 'SELECT * FROM events_calendar2 WHERE id = $1'
                : 'SELECT * FROM events WHERE id = $1';
              
              const events = await query(eventQuery, [change.event_id]);
              if (events.length > 0) {
                const event = events[0];
                eventData = {
                  id: event.id,
                  googleEventId: event.google_event_id,
                  title: event.title,
                  location: event.location,
                  address: event.address,
                  startTime: event.start_time,
                  endTime: event.end_time,
                  description: event.description,
                  zone: event.strip_zone,
                  lat: event.lat ? parseFloat(event.lat) : null,
                  lng: event.lng ? parseFloat(event.lng) : null,
                };
              }
            }

            // Send change notification
            const eventId = Date.now();
            res.write(`id: ${eventId}\n`);
            res.write(`event: event-change\n`);
            res.write(`data: ${JSON.stringify({
              changeId: change.id,
              eventId: change.event_id,
              changeType: change.change_type,
              tableName: change.table_name,
              changedAt: change.changed_at.toISOString(),
              event: eventData,
            })}\n\n`);

            // Mark change as processed
            await query(
              'UPDATE event_changes SET processed = true WHERE id = $1',
              [change.id]
            );
          } catch (error: any) {
            console.error(`[SSE] Error processing change ${change.id}:`, error);
          }
        }
      }
    } catch (error: any) {
      console.error(`[SSE] Error polling changes:`, error);
    }
  }, 5000);

  // Handle client disconnect
  req.on('close', () => {
    console.log(`[SSE] Client disconnected: ${connectionId}`);
    clearInterval(keepaliveInterval);
    clearInterval(pollInterval);
    activeConnections.delete(connectionId);
    try {
      res.end();
    } catch (e) {
      // Already closed
    }
  });

  // Handle errors
  req.on('error', (error) => {
    console.error(`[SSE] Connection error for ${connectionId}:`, error);
    clearInterval(keepaliveInterval);
    clearInterval(pollInterval);
    activeConnections.delete(connectionId);
    try {
      res.end();
    } catch (e) {
      // Already closed
    }
  });
}

