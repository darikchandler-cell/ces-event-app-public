import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query, queryOne } from '../utils/db';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../utils/auth';
import { handleError } from '../utils/error-handler';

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

    const { name, eventIds, optimizedOrder } = req.body;

    if (!name || !eventIds || !Array.isArray(eventIds)) {
      return res.status(400).json({ error: 'Name and event IDs are required' });
    }

    // Deactivate existing routes with same name
    await query(
      'UPDATE user_routes SET is_active = false WHERE user_id = $1 AND name = $2',
      [decoded.userId, name]
    );

    // Create new route
    const result = await queryOne<{ id: string }>(
      `INSERT INTO user_routes (user_id, name, event_ids, optimized_order, is_active)
       VALUES ($1, $2, $3, $4, true)
       RETURNING id`,
      [decoded.userId, name, eventIds, optimizedOrder || eventIds.map((_: any, i: number) => i)]
    );

    return res.status(200).json({
      success: true,
      routeId: result?.id,
    });
  } catch (error) {
    console.error('Save route error:', error);
    
    // Report error (extract userId if available)
    let userId: string | undefined;
    try {
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        const decoded = jwt.verify(token, getJwtSecret()) as { userId: string };
        userId = decoded.userId;
      }
    } catch {
      // Ignore errors in extracting userId
    }
    
    await handleError(error, res, {
      endpoint: '/api/routes/save',
      method: 'POST',
      userId,
      userAgent: req.headers['user-agent'],
    });
  }
}

