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
  } catch (error) {
    console.error('Restore event error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

