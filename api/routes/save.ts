import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query, queryOne } from '../utils/db';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../utils/auth';
import { handleError } from '../utils/error-handler';
import { setCorsHeaders, handleCorsPreflight } from '../utils/cors';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // #region agent log
  fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'routes/save.ts:7',message:'Handler entry',data:{method:req.method,hasOrigin:!!req.headers.origin,origin:req.headers.origin},timestamp:Date.now(),sessionId:'debug-session',runId:'post-fix',hypothesisId:'A'})}).catch(()=>{});
  // #endregion
  // Set CORS headers for all requests
  setCorsHeaders(req, res);
  // #region agent log
  fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'routes/save.ts:10',message:'CORS config check',data:{origin:req.headers.origin,usingCorsUtility:true},timestamp:Date.now(),sessionId:'debug-session',runId:'post-fix',hypothesisId:'A'})}).catch(()=>{});
  // #endregion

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
    // #region agent log
    fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'routes/save.ts:32',message:'Auth verified',data:{userId:decoded.userId},timestamp:Date.now(),sessionId:'debug-session',runId:'audit-run',hypothesisId:'D'})}).catch(()=>{});
    // #endregion

    const { name, eventIds, optimizedOrder } = req.body;
    // #region agent log
    fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'routes/save.ts:35',message:'Input validation check',data:{nameLength:name?.length,nameType:typeof name,eventIdsLength:eventIds?.length,eventIdsIsArray:Array.isArray(eventIds),optimizedOrderLength:optimizedOrder?.length},timestamp:Date.now(),sessionId:'debug-session',runId:'audit-run',hypothesisId:'B'})}).catch(()=>{});
    // #endregion

    if (!name || !eventIds || !Array.isArray(eventIds)) {
      return res.status(400).json({ error: 'Name and event IDs are required' });
    }

    // Validate input lengths and sizes
    if (typeof name !== 'string' || name.length === 0 || name.length > 255) {
      return res.status(400).json({ error: 'Name must be a string between 1 and 255 characters' });
    }

    if (eventIds.length === 0) {
      return res.status(400).json({ error: 'At least one event ID is required' });
    }

    if (eventIds.length > 100) {
      return res.status(400).json({ error: 'Maximum 100 event IDs allowed' });
    }

    // Validate event IDs are strings/UUIDs
    if (!eventIds.every((id: any) => typeof id === 'string' && id.length > 0)) {
      return res.status(400).json({ error: 'All event IDs must be non-empty strings' });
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

