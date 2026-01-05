import type { VercelRequest, VercelResponse } from '@vercel/node';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../utils/auth';
import { setCorsHeaders, handleCorsPreflight } from '../utils/cors';
import { query, queryOne } from '../utils/db';

const EXPO_PUSH_API_URL = process.env.EXPO_PUSH_API_URL || 'https://exp.host/--/api/v2/push/send';
const EXPO_ACCESS_TOKEN = process.env.EXPO_ACCESS_TOKEN;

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
  // Set CORS headers for all requests
  setCorsHeaders(req, res);

  // Handle CORS preflight
  if (handleCorsPreflight(req, res)) {
    return;
  }

  // Extract action from URL path or query parameter
  // Vercel dynamic routes: /api/events/detect-changes -> req.query.action should be 'detect-changes'
  // Multiple fallback methods to ensure it works in all environments
  let action = '';
  
  try {
    // Method 1: Try req.query.action (Vercel production default)
    if (req.query.action) {
      action = String(req.query.action);
      console.log(`[events/[action]] Action from req.query.action: ${action}`);
    }
    
    // Method 2: Extract from req.url if available
    if (!action && req.url) {
      const urlParts = req.url.split('?')[0].split('/').filter(Boolean);
      const eventsIndex = urlParts.indexOf('events');
      if (eventsIndex >= 0 && urlParts[eventsIndex + 1]) {
        action = urlParts[eventsIndex + 1];
        console.log(`[events/[action]] Action from req.url: ${action} (URL: ${req.url})`);
      }
    }
    
    // Method 3: Try to extract from request path in headers
    if (!action && req.headers['x-vercel-path']) {
      const path = String(req.headers['x-vercel-path']);
      const urlParts = path.split('?')[0].split('/').filter(Boolean);
      const eventsIndex = urlParts.indexOf('events');
      if (eventsIndex >= 0 && urlParts[eventsIndex + 1]) {
        action = urlParts[eventsIndex + 1];
        console.log(`[events/[action]] Action from x-vercel-path header: ${action}`);
      }
    }
  } catch (error: any) {
    console.error(`[events/[action]] Error extracting action:`, error);
  }

  if (!action) {
    console.warn(`[events/[action]] ⚠️ Could not extract action. req.url: ${req.url}, req.query:`, req.query);
    return res.status(404).json({ error: 'Action not found', debug: { url: req.url, query: req.query } });
  }

  console.log(`[events/[action]] ✅ Final action: ${action}`);

  try {
    switch (action) {
      case 'detect-changes':
        return await handleDetectChanges(req, res);
      case 'push':
        // For backward compatibility, 'push' action defaults to 'register'
        const pushAction = (req.query.pushAction as string) || 'register';
        return await handlePush(req, res, pushAction);
      case 'stream':
        return await handleStream(req, res);
      default:
        return res.status(404).json({ error: `Action '${action}' not found` });
    }
  } catch (error: any) {
    console.error(`[events/[action]] Error handling ${action}:`, error);
    return res.status(500).json({ 
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? error?.message : undefined
    });
  }
}

// Detect Changes Handler
async function handleDetectChanges(req: VercelRequest, res: VercelResponse) {
  // Allow GET for cron jobs, POST for manual trigger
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

  try {
    // Get unprocessed changes from the last hour
    const changes = await query<{
      id: string;
      event_id: string;
      table_name: string;
      change_type: string;
      changed_at: Date;
    }>(
      `SELECT id, event_id, table_name, change_type, changed_at
       FROM event_changes
       WHERE processed = false
         AND changed_at > NOW() - INTERVAL '1 hour'
       ORDER BY changed_at ASC
       LIMIT 100`
    );

    if (changes.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'No new changes detected',
        processed: 0,
      });
    }

    // Group changes by type for better notifications
    const inserts = changes.filter(c => c.change_type === 'insert');
    const updates = changes.filter(c => c.change_type === 'update');
    const deletes = changes.filter(c => c.change_type === 'delete');

    // Get all unique user IDs who should be notified
    // For now, notify all active users (in future, could filter by event preferences)
    const activeUsers = await query<{ user_id: string }>(
      `SELECT DISTINCT user_id
       FROM user_sessions
       WHERE expires_at > NOW()
       ORDER BY last_active DESC
       LIMIT 1000`
    );

    const userIds = activeUsers.map(u => u.user_id);

    let pushSent = 0;
    let pushFailed = 0;

    // Send push notifications if there are significant changes
    if (userIds.length > 0 && (inserts.length > 0 || updates.length > 5 || deletes.length > 0)) {
      let title = '';
      let body = '';

      if (inserts.length > 0) {
        title = 'New Events Available';
        body = `${inserts.length} new event${inserts.length > 1 ? 's' : ''} added to the calendar`;
      } else if (updates.length > 5) {
        title = 'Events Updated';
        body = `${updates.length} events have been updated`;
      } else if (deletes.length > 0) {
        title = 'Events Removed';
        body = `${deletes.length} event${deletes.length > 1 ? 's' : ''} removed from calendar`;
      }

      if (title && body) {
        const pushResult = await sendPushNotification(
          userIds,
          title,
          body,
          {
            type: 'event-changes',
            inserts: inserts.length,
            updates: updates.length,
            deletes: deletes.length,
          }
        );
        pushSent = pushResult.sent;
        pushFailed = pushResult.failed;
      }
    }

    // Mark changes as processed
    const changeIds = changes.map(c => c.id);
    if (changeIds.length > 0) {
      await query(
        `UPDATE event_changes 
         SET processed = true 
         WHERE id = ANY($1::uuid[])`,
        [changeIds]
      );
    }

    // Clean up old processed changes (older than 24 hours)
    await query(
      `DELETE FROM event_changes 
       WHERE processed = true 
         AND changed_at < NOW() - INTERVAL '24 hours'`
    );

    return res.status(200).json({
      success: true,
      processed: changes.length,
      breakdown: {
        inserts: inserts.length,
        updates: updates.length,
        deletes: deletes.length,
      },
      notifications: {
        usersNotified: userIds.length,
        pushSent,
        pushFailed,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('[DetectChanges] Error:', error);
    return res.status(500).json({
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? error?.message : undefined,
    });
  }
}

// Push Handler
async function handlePush(req: VercelRequest, res: VercelResponse, pushAction: string) {
  if (pushAction === 'register') {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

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
        details: jwtError.message
      });
    }

    const { expoPushToken, deviceId, platform } = req.body;

    if (!expoPushToken || typeof expoPushToken !== 'string') {
      return res.status(400).json({ error: 'expoPushToken is required and must be a string' });
    }

    if (!platform || !['ios', 'android', 'web'].includes(platform)) {
      return res.status(400).json({ error: 'platform must be ios, android, or web' });
    }

    // Validate Expo push token format
    if (!expoPushToken.startsWith('ExponentPushToken[') && !expoPushToken.startsWith('ExpoPushToken[')) {
      return res.status(400).json({ error: 'Invalid Expo push token format' });
    }

    try {
      // Deactivate existing tokens for this device
      if (deviceId) {
        await query(
          'UPDATE user_push_tokens SET is_active = false WHERE user_id = $1 AND device_id = $2',
          [decoded.userId, deviceId]
        );
      }

      // Check if token already exists
      const existing = await queryOne<{ id: string }>(
        'SELECT id FROM user_push_tokens WHERE user_id = $1 AND expo_push_token = $2',
        [decoded.userId, expoPushToken]
      );

      if (existing) {
        // Reactivate and update
        await query(
          'UPDATE user_push_tokens SET is_active = true, device_id = $1, platform = $2, last_used_at = NOW() WHERE id = $3',
          [deviceId || null, platform, existing.id]
        );
      } else {
        // Insert new token
        await query(
          `INSERT INTO user_push_tokens (user_id, expo_push_token, device_id, platform, is_active)
           VALUES ($1, $2, $3, $4, true)`,
          [decoded.userId, expoPushToken, deviceId || null, platform]
        );
      }

      return res.status(200).json({ success: true, message: 'Push token registered' });
    } catch (error: any) {
      console.error('[Push] Error registering token:', error);
      return res.status(500).json({ error: 'Failed to register push token' });
    }
  } else {
    return res.status(404).json({ error: `Push action '${pushAction}' not found` });
  }
}

// Stream Handler (SSE)
async function handleStream(req: VercelRequest, res: VercelResponse) {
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

/**
 * Send push notification to users
 * Internal function - called by change detection service
 */
async function sendPushNotification(
  userIds: string[],
  title: string,
  body: string,
  data?: Record<string, any>
): Promise<{ sent: number; failed: number }> {
  if (userIds.length === 0) {
    return { sent: 0, failed: 0 };
  }

  // Get active push tokens for users
  const tokens = await query<{
    expo_push_token: string;
    platform: string;
  }>(
    `SELECT DISTINCT expo_push_token, platform
     FROM user_push_tokens
     WHERE user_id = ANY($1::uuid[])
       AND is_active = true`,
    [userIds]
  );

  if (tokens.length === 0) {
    return { sent: 0, failed: 0 };
  }

  // Prepare push messages
  const messages = tokens.map(token => ({
    to: token.expo_push_token,
    sound: 'default',
    title,
    body,
    data: data || {},
    priority: 'high',
    channelId: 'default',
  }));

  // Send in batches of 100 (Expo limit)
  const batchSize = 100;
  let sent = 0;
  let failed = 0;

  for (let i = 0; i < messages.length; i += batchSize) {
    const batch = messages.slice(i, i + batchSize);
    
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      
      if (EXPO_ACCESS_TOKEN) {
        headers['Authorization'] = `Bearer ${EXPO_ACCESS_TOKEN}`;
      }

      const response = await fetch(EXPO_PUSH_API_URL, {
        method: 'POST',
        headers,
        body: JSON.stringify(batch),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`[Push] Expo API error: ${response.status} - ${errorText}`);
        failed += batch.length;
        continue;
      }

      const result = await response.json() as {
        data?: Array<{
          status: string;
          to?: string;
          message?: string;
        }>;
      };
      
      // Check for errors in response
      if (result.data) {
        for (const item of result.data) {
          if (item.status === 'ok') {
            sent++;
          } else {
            failed++;
            console.error(`[Push] Failed to send to ${item.to}: ${item.message || 'Unknown error'}`);
          }
        }
      }
    } catch (error: any) {
      console.error(`[Push] Error sending batch:`, error);
      failed += batch.length;
    }
  }

  return { sent, failed };
}

