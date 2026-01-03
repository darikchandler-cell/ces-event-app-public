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

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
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
  } catch (error) {
    console.error('Skip event error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

