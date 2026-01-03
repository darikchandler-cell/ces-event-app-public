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
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, getJwtSecret()) as { userId: string };

    const routes = await query(
      `SELECT id, name, event_ids, optimized_order, is_active, created, updated
       FROM user_routes
       WHERE user_id = $1
       ORDER BY updated DESC`,
      [decoded.userId]
    );

    return res.status(200).json({
      routes: routes.map((route: any) => ({
        id: route.id,
        name: route.name,
        eventIds: route.event_ids,
        optimizedOrder: route.optimized_order,
        isActive: route.is_active,
        created: route.created,
        updated: route.updated,
      })),
    });
  } catch (error) {
    console.error('List routes error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

