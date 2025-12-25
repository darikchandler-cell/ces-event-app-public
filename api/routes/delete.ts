import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from '../utils/db';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../utils/auth';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'DELETE') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, getJwtSecret()) as { userId: string };

    const { routeId } = req.query;

    if (!routeId) {
      return res.status(400).json({ error: 'Route ID is required' });
    }

    await query(
      'DELETE FROM user_routes WHERE id = $1 AND user_id = $2',
      [routeId, decoded.userId]
    );

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Delete route error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

