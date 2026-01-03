import type { VercelRequest, VercelResponse } from '@vercel/node';
import { queryOne } from '../utils/db';
import jwt from 'jsonwebtoken';
import { getJwtSecret, getJwtRefreshSecret } from '../utils/auth';
import { handleError } from '../utils/error-handler';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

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

    // Create or update session
    await queryOne(
      `INSERT INTO user_sessions (user_id, access_token, refresh_token, expires_at)
       VALUES ($1, $2, $3, NOW() + INTERVAL '7 days')
       ON CONFLICT (user_id) DO UPDATE
       SET access_token = $2, refresh_token = $3, expires_at = NOW() + INTERVAL '7 days', last_active = NOW()`,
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

