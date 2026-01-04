import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query, queryOne } from '../utils/db';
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

  // Extract action from URL path or query parameter
  // Vercel dynamic routes: /api/user/skip-event -> req.query.action should be 'skip-event'
  // Multiple fallback methods to ensure it works in all environments
  let action = '';
  
  // Method 1: Try req.query.action (Vercel production default)
  if (req.query.action) {
    action = String(req.query.action);
    console.log(`[user/[action].ts] Action from req.query.action: ${action}`);
  }
  
  // Method 2: Extract from req.url if available
  if (!action && req.url) {
    const urlParts = req.url.split('?')[0].split('/').filter(Boolean);
    const userIndex = urlParts.indexOf('user');
    if (userIndex >= 0 && urlParts[userIndex + 1]) {
      action = urlParts[userIndex + 1];
      console.log(`[user/[action].ts] Action from req.url: ${action} (URL: ${req.url})`);
    }
  }
  
  // Method 3: Try to extract from request path in headers
  if (!action && req.headers['x-vercel-path']) {
    const path = String(req.headers['x-vercel-path']);
    const urlParts = path.split('?')[0].split('/').filter(Boolean);
    const userIndex = urlParts.indexOf('user');
    if (userIndex >= 0 && urlParts[userIndex + 1]) {
      action = urlParts[userIndex + 1];
      console.log(`[user/[action].ts] Action from x-vercel-path header: ${action}`);
    }
  }
  
  // Log final action value for debugging
  if (!action) {
    console.warn(`[user/[action].ts] ⚠️ Could not extract action. req.url: ${req.url}, req.query:`, req.query);
  } else {
    console.log(`[user/[action].ts] ✅ Final action: ${action}`);
  }

  try {
    switch (action) {
      case 'skip-event':
        return await handleSkipEvent(req, res);
      case 'restore-event':
        return await handleRestoreEvent(req, res);
      case 'star-event':
        return await handleStarEvent(req, res);
      case 'unstar-event':
        return await handleUnstarEvent(req, res);
      default:
        return res.status(404).json({ error: 'Action not found' });
    }
  } catch (error) {
    console.error(`User ${action} error:`, error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// Skip Event Handler
async function handleSkipEvent(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.substring(7);
  const decoded = jwt.verify(token, getJwtSecret()) as { userId: string };

  const { eventId, reason } = req.body;

  if (!eventId || typeof eventId !== 'string') {
    return res.status(400).json({ error: 'Event ID is required and must be a string' });
  }

  // Validate UUID format
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(eventId)) {
    return res.status(400).json({ error: 'Invalid event ID format' });
  }

  // Validate reason length if provided
  if (reason && (typeof reason !== 'string' || reason.length > 500)) {
    return res.status(400).json({ error: 'Reason must be a string with max 500 characters' });
  }

  // Check if already skipped
  const existing = await queryOne<{ id: string }>(
    'SELECT id FROM user_skipped_events WHERE user_id = $1 AND event_id = $2',
    [decoded.userId, eventId]
  );

  if (existing) {
    return res.status(200).json({ message: 'Event already skipped' });
  }

  // Add to skipped events
  await query(
    `INSERT INTO user_skipped_events (user_id, event_id, reason)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, event_id) DO NOTHING`,
    [decoded.userId, eventId, reason || 'user_choice']
  );

  return res.status(200).json({ success: true });
}

// Restore Event Handler
async function handleRestoreEvent(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.substring(7);
  const decoded = jwt.verify(token, getJwtSecret()) as { userId: string };

  const { eventId } = req.body;

  if (!eventId || typeof eventId !== 'string') {
    return res.status(400).json({ error: 'Event ID is required and must be a string' });
  }

  // Validate UUID format
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(eventId)) {
    return res.status(400).json({ error: 'Invalid event ID format' });
  }

  // Remove from skipped events
  await query(
    'DELETE FROM user_skipped_events WHERE user_id = $1 AND event_id = $2',
    [decoded.userId, eventId]
  );

  return res.status(200).json({ success: true });
}

// Star Event Handler
async function handleStarEvent(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.substring(7);
  const decoded = jwt.verify(token, getJwtSecret()) as { userId: string };

  const { eventId } = req.body;

  if (!eventId || typeof eventId !== 'string') {
    return res.status(400).json({ error: 'Event ID is required and must be a string' });
  }

  // Validate UUID format
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(eventId)) {
    return res.status(400).json({ error: 'Invalid event ID format' });
  }

  // Check if already starred
  const existing = await queryOne<{ id: string }>(
    'SELECT id FROM user_starred_events WHERE user_id = $1 AND event_id = $2',
    [decoded.userId, eventId]
  );

  if (existing) {
    return res.status(200).json({ success: true, message: 'Event already starred' });
  }

  // Add to starred events
  await query(
    `INSERT INTO user_starred_events (user_id, event_id)
     VALUES ($1, $2)
     ON CONFLICT (user_id, event_id) DO NOTHING`,
    [decoded.userId, eventId]
  );

  return res.status(200).json({ success: true });
}

// Unstar Event Handler
async function handleUnstarEvent(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.substring(7);
  const decoded = jwt.verify(token, getJwtSecret()) as { userId: string };

  const { eventId } = req.body;

  if (!eventId || typeof eventId !== 'string') {
    return res.status(400).json({ error: 'Event ID is required and must be a string' });
  }

  // Validate UUID format
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(eventId)) {
    return res.status(400).json({ error: 'Invalid event ID format' });
  }

  // Remove from starred events
  await query(
    'DELETE FROM user_starred_events WHERE user_id = $1 AND event_id = $2',
    [decoded.userId, eventId]
  );

  return res.status(200).json({ success: true });
}

