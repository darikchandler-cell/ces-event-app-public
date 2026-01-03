import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query, queryOne } from '../utils/db';
import jwt from 'jsonwebtoken';
import { getJwtSecret, getJwtRefreshSecret } from '../utils/auth';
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
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Find user
    const user = await queryOne<{
      id: string;
      email: string;
      notification_preference_minutes: number;
      proximity_radius_miles: number;
    }>(
      'SELECT id, email, notification_preference_minutes, proximity_radius_miles FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    if (!user) {
      return res.status(404).json({ error: 'Email not found' });
    }

    // Update last login
    await queryOne(
      'UPDATE users SET last_login = NOW() WHERE id = $1',
      [user.id]
    );

    // Generate tokens
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      getJwtSecret(),
      { expiresIn: '7d' }
    );

    const refreshToken = jwt.sign(
      { userId: user.id },
      getJwtRefreshSecret(),
      { expiresIn: '30d' }
    );

    // Delete existing sessions for this user, then create new session
    await query(
      'DELETE FROM user_sessions WHERE user_id = $1',
      [user.id]
    );
    
    await query(
      `INSERT INTO user_sessions (user_id, access_token, refresh_token, expires_at, last_active)
       VALUES ($1, $2, $3, NOW() + INTERVAL '7 days', NOW())`,
      [user.id, token, refreshToken]
    );

    return res.status(200).json({
      token,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        notificationPreferenceMinutes: user.notification_preference_minutes,
        proximityRadiusMiles: user.proximity_radius_miles,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    
    // Report error
    await handleError(error, res, {
      endpoint: '/api/auth/login',
      method: 'POST',
      userAgent: req.headers['user-agent'],
    });
  }
}

