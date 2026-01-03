import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query, queryOne } from '../utils/db';
import jwt from 'jsonwebtoken';
import { getJwtSecret, getJwtRefreshSecret } from '../utils/auth';
import { handleError } from '../utils/error-handler';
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
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token is required' });
    }

    // Verify refresh token
    let decoded: { userId: string };
    try {
      decoded = jwt.verify(refreshToken, getJwtRefreshSecret()) as { userId: string };
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
        return res.status(401).json({ error: 'Invalid or expired refresh token' });
      }
      throw error;
    }

    // Verify refresh token exists in database and is valid
    // Note: JWT expiration is already checked above, but we verify it exists in DB
    const session = await queryOne<{
      id: string;
      user_id: string;
      refresh_token: string;
    }>(
      `SELECT id, user_id, refresh_token
       FROM user_sessions 
       WHERE user_id = $1 AND refresh_token = $2`,
      [decoded.userId, refreshToken]
    );

    if (!session) {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }

    // Get user data
    const user = await queryOne<{
      id: string;
      email: string;
      notification_preference_minutes: number;
      proximity_radius_miles: number;
    }>(
      'SELECT id, email, notification_preference_minutes, proximity_radius_miles FROM users WHERE id = $1',
      [decoded.userId]
    );

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Generate new tokens
    const newToken = jwt.sign(
      { userId: user.id, email: user.email },
      getJwtSecret(),
      { expiresIn: '7d' }
    );

    const newRefreshToken = jwt.sign(
      { userId: user.id },
      getJwtRefreshSecret(),
      { expiresIn: '30d' }
    );

    // Update session with new tokens
    await query(
      `UPDATE user_sessions 
       SET access_token = $1, refresh_token = $2, expires_at = NOW() + INTERVAL '7 days', last_active = NOW()
       WHERE id = $3`,
      [newToken, newRefreshToken, session.id]
    );

    return res.status(200).json({
      token: newToken,
      refreshToken: newRefreshToken,
      user: {
        id: user.id,
        email: user.email,
        notificationPreferenceMinutes: user.notification_preference_minutes,
        proximityRadiusMiles: user.proximity_radius_miles,
      },
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    
    // Report error
    await handleError(error, res, {
      endpoint: '/api/auth/refresh',
      method: 'POST',
      userAgent: req.headers['user-agent'],
    });
  }
}

