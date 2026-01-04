import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query, queryOne } from '../utils/db';
import jwt from 'jsonwebtoken';
import { authService } from './auth-service';
import { getJwtSecret, getJwtRefreshSecret } from '../utils/auth';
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
    const { email, accessCode } = req.body;
    // #region agent log
    fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'auth/register.ts:26',message:'Registration input check',data:{emailLength:email?.length,accessCodeLength:accessCode?.length,emailType:typeof email,accessCodeType:typeof accessCode},timestamp:Date.now(),sessionId:'debug-session',runId:'post-fix',hypothesisId:'B'})}).catch(()=>{});
    // #endregion

    if (!email || !accessCode) {
      return res.status(400).json({ error: 'Email and access code are required' });
    }

    // Validate email format and length
    if (typeof email !== 'string' || email.length === 0 || email.length > 255) {
      return res.status(400).json({ error: 'Email must be a string between 1 and 255 characters' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    // Validate access code
    if (typeof accessCode !== 'string' || accessCode.length === 0 || accessCode.length > 50) {
      return res.status(400).json({ error: 'Access code must be a string between 1 and 50 characters' });
    }
    // #region agent log
    fetch('http://127.0.0.1:7246/ingest/36511bec-ca59-42dc-becf-35fafbf11ef4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'auth/register.ts:36',message:'Email validation passed',data:{emailLength:email.length,emailMaxLength:email.length>255},timestamp:Date.now(),sessionId:'debug-session',runId:'post-fix',hypothesisId:'B'})}).catch(()=>{});
    // #endregion

    // Verify access code
    const codeValid = await authService.verifyCode(accessCode);
    if (!codeValid) {
      return res.status(403).json({ error: 'Invalid access code' });
    }

    // Check if user already exists
    const existingUser = await queryOne<{
      id: string;
      email: string;
      notification_preference_minutes: number;
      proximity_radius_miles: number;
    }>(
      'SELECT id, email, notification_preference_minutes, proximity_radius_miles FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    // If user already exists, automatically log them in instead of returning 409
    if (existingUser) {
      // Update last login
      await queryOne(
        'UPDATE users SET last_login = NOW() WHERE id = $1',
        [existingUser.id]
      );

      // Generate tokens
      const token = jwt.sign(
        { userId: existingUser.id, email: existingUser.email },
        getJwtSecret(),
        { expiresIn: '7d' }
      );

      const refreshToken = jwt.sign(
        { userId: existingUser.id },
        getJwtRefreshSecret(),
        { expiresIn: '30d' }
      );

      // Delete existing sessions for this user, then create new session
      await query(
        'DELETE FROM user_sessions WHERE user_id = $1',
        [existingUser.id]
      );
      
      await query(
        `INSERT INTO user_sessions (user_id, access_token, refresh_token, expires_at, last_active)
         VALUES ($1, $2, $3, NOW() + INTERVAL '7 days', NOW())`,
        [existingUser.id, token, refreshToken]
      );

      return res.status(200).json({
        token,
        refreshToken,
        user: {
          id: existingUser.id,
          email: existingUser.email,
          notificationPreferenceMinutes: existingUser.notification_preference_minutes,
          proximityRadiusMiles: existingUser.proximity_radius_miles,
        },
      });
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

