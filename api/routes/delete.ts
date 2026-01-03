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
    // #region agent log
    fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'routes/delete.ts:31',message:'Auth before delete',data:{userId:decoded.userId,routeId:req.query.routeId},timestamp:Date.now(),sessionId:'debug-session',runId:'post-fix',hypothesisId:'D'})}).catch(()=>{});
    // #endregion

    const { routeId } = req.query;

    if (!routeId || typeof routeId !== 'string') {
      return res.status(400).json({ error: 'Route ID is required' });
    }

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(routeId)) {
      return res.status(400).json({ error: 'Invalid route ID format' });
    }

    // Verify route exists and belongs to user before deletion
    const route = await queryOne<{ id: string }>(
      'SELECT id FROM user_routes WHERE id = $1 AND user_id = $2',
      [routeId, decoded.userId]
    );

    if (!route) {
      return res.status(404).json({ error: 'Route not found or access denied' });
    }

    // #region agent log
    fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'routes/delete.ts:39',message:'Before delete query',data:{userId:decoded.userId,routeId,routeExists:!!route},timestamp:Date.now(),sessionId:'debug-session',runId:'post-fix',hypothesisId:'D'})}).catch(()=>{});
    // #endregion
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

