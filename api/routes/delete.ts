import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from '../utils/db';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../utils/auth';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Set CORS headers for all requests
  const origin = req.headers.origin || '*';
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Max-Age', '86400'); // 24 hours

  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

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

