import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query, queryOne } from '../utils/db';
import jwt from 'jsonwebtoken';
import { authService } from './auth-service';
import { getJwtSecret, getJwtRefreshSecret } from '../utils/auth';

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
    const { email, accessCode } = req.body;

    if (!email || !accessCode) {
      return res.status(400).json({ error: 'Email and access code are required' });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    // Verify access code
    const codeValid = await authService.verifyCode(accessCode);
    if (!codeValid) {
      return res.status(403).json({ error: 'Invalid access code' });
    }

    // Check if user already exists
    const existingUser = await queryOne<{ id: string }>(
      'SELECT id FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    if (existingUser) {
      return res.status(409).json({ error: 'Email already registered. Please sign in instead.' });
    }

    // Get access code ID
    const accessCodeRecord = await queryOne<{ id: string }>(
      'SELECT id FROM access_codes WHERE code = $1',
      [accessCode.toUpperCase()]
    );

    // Create user
    const user = await queryOne<{
      id: string;
      email: string;
      notification_preference_minutes: number;
      proximity_radius_miles: number;
    }>(
      `INSERT INTO users (email, access_code_id, notification_preference_minutes, proximity_radius_miles)
       VALUES ($1, $2, $3, $4)
       RETURNING id, email, notification_preference_minutes, proximity_radius_miles`,
      [email.toLowerCase(), accessCodeRecord?.id || null, 30, 5]
    );

    if (!user) {
      return res.status(500).json({ error: 'Failed to create user' });
    }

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

    // Create session
    await query(
      `INSERT INTO user_sessions (user_id, access_token, refresh_token, expires_at)
       VALUES ($1, $2, $3, NOW() + INTERVAL '7 days')`,
      [user.id, token, refreshToken]
    );

    return res.status(201).json({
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
    console.error('Registration error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

