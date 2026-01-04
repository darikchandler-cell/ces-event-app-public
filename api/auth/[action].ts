import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query, queryOne } from '../utils/db';
import jwt from 'jsonwebtoken';
import { authService } from './auth-service';
import { getJwtSecret, getJwtRefreshSecret } from '../utils/auth';
import { handleError } from '../utils/error-handler';
import { setCorsHeaders, handleCorsPreflight } from '../utils/cors';
import accessCodes from '../../config/access-codes.json';

// Type assertion for JSON import
const typedAccessCodes = accessCodes as { activeCodes: string[]; revokedCodes: string[]; notes?: string };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Set CORS headers for all requests
  setCorsHeaders(req, res);

  // Handle CORS preflight
  if (handleCorsPreflight(req, res)) {
    return;
  }

  // Extract action from URL path or query parameter
  // Vercel dynamic routes: /api/auth/verify-code -> req.query.action should be 'verify-code'
  // Multiple fallback methods to ensure it works in all environments
  let action = '';
  
  // Method 1: Try req.query.action (Vercel production default)
  if (req.query.action) {
    action = String(req.query.action);
    console.log(`[auth/[action].ts] Action from req.query.action: ${action}`);
  }
  
  // Method 2: Extract from req.url if available
  if (!action && req.url) {
    const urlParts = req.url.split('?')[0].split('/').filter(Boolean);
    const authIndex = urlParts.indexOf('auth');
    if (authIndex >= 0 && urlParts[authIndex + 1]) {
      action = urlParts[authIndex + 1];
      console.log(`[auth/[action].ts] Action from req.url: ${action} (URL: ${req.url})`);
    }
  }
  
  // Method 3: Try to extract from request path in headers
  if (!action && req.headers['x-vercel-path']) {
    const path = String(req.headers['x-vercel-path']);
    const urlParts = path.split('?')[0].split('/').filter(Boolean);
    const authIndex = urlParts.indexOf('auth');
    if (authIndex >= 0 && urlParts[authIndex + 1]) {
      action = urlParts[authIndex + 1];
      console.log(`[auth/[action].ts] Action from x-vercel-path header: ${action}`);
    }
  }
  
  // Log final action value for debugging
  if (!action) {
    console.warn(`[auth/[action].ts] ⚠️ Could not extract action. req.url: ${req.url}, req.query:`, req.query);
  } else {
    console.log(`[auth/[action].ts] ✅ Final action: ${action}`);
  }

  try {
    switch (action) {
      case 'verify-code':
        return await handleVerifyCode(req, res);
      case 'register':
        return await handleRegister(req, res);
      case 'login':
        return await handleLogin(req, res);
      case 'refresh':
        return await handleRefresh(req, res);
      case 'verify':
        return await handleVerify(req, res);
      default:
        return res.status(404).json({ error: 'Action not found' });
    }
  } catch (error) {
    console.error(`Auth ${action} error:`, error);
    await handleError(error, res, {
      endpoint: `/api/auth/${action}`,
      method: req.method || 'GET',
      userAgent: req.headers['user-agent'],
    });
  }
}

// Verify Code Handler
async function handleVerifyCode(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { code } = req.body;

  if (!code || typeof code !== 'string') {
    return res.status(400).json({ error: 'Access code is required' });
  }

  const upperCode = code.toUpperCase().trim();

  // Check config file first
  const isInConfig = typedAccessCodes.activeCodes.includes(upperCode);
  const isRevoked = typedAccessCodes.revokedCodes.includes(upperCode);

  if (isRevoked) {
    return res.status(403).json({ error: 'Access code has been revoked' });
  }

  if (isInConfig) {
    // Update usage in database if code exists there
    await queryOne(
      `UPDATE access_codes 
       SET usage_count = usage_count + 1, last_used_at = NOW() 
       WHERE code = $1 
       RETURNING id`,
      [upperCode]
    );

    return res.status(200).json({ valid: true });
  }

  // Check database
  const accessCode = await queryOne<{ id: string; revoked_at: string | null }>(
    `SELECT id, revoked_at FROM access_codes WHERE code = $1`,
    [upperCode]
  );

  if (!accessCode) {
    return res.status(403).json({ error: 'Invalid access code' });
  }

  if (accessCode.revoked_at) {
    return res.status(403).json({ error: 'Access code has been revoked' });
  }

  // Update usage
  await queryOne(
    `UPDATE access_codes 
     SET usage_count = usage_count + 1, last_used_at = NOW() 
     WHERE id = $1`,
    [accessCode.id]
  );

  return res.status(200).json({ valid: true });
}

// Register Handler
async function handleRegister(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { email, accessCode } = req.body;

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

    // Clean up expired sessions for this user (keep active sessions)
    await query(
      `DELETE FROM user_sessions 
       WHERE user_id = $1 AND (expires_at < NOW() OR expires_at IS NULL)`,
      [existingUser.id]
    );
    
    // Create new session (allows multiple active sessions per user)
    await query(
      `INSERT INTO user_sessions (user_id, access_token, refresh_token, expires_at, last_active)
       VALUES ($1, $2, $3, NOW() + INTERVAL '30 days', NOW())`,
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

  // Clean up expired sessions for this user (keep active sessions)
  await query(
    `DELETE FROM user_sessions 
     WHERE user_id = $1 AND (expires_at < NOW() OR expires_at IS NULL)`,
    [user.id]
  );
  
  // Create new session (allows multiple active sessions per user)
  await query(
    `INSERT INTO user_sessions (user_id, access_token, refresh_token, expires_at, last_active)
     VALUES ($1, $2, $3, NOW() + INTERVAL '30 days', NOW())`,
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
}

// Login Handler
async function handleLogin(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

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

  // Clean up expired sessions for this user (keep active sessions)
  await query(
    `DELETE FROM user_sessions 
     WHERE user_id = $1 AND (expires_at < NOW() OR expires_at IS NULL)`,
    [user.id]
  );
  
  // Create new session (allows multiple active sessions per user)
  await query(
    `INSERT INTO user_sessions (user_id, access_token, refresh_token, expires_at, last_active)
     VALUES ($1, $2, $3, NOW() + INTERVAL '30 days', NOW())`,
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
}

// Refresh Handler
async function handleRefresh(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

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
  // Also check that the session hasn't expired
  const session = await queryOne<{
    id: string;
    user_id: string;
    refresh_token: string;
  }>(
    `SELECT id, user_id, refresh_token
     FROM user_sessions 
     WHERE user_id = $1 
       AND refresh_token = $2
       AND (expires_at IS NULL OR expires_at > NOW())`,
    [decoded.userId, refreshToken]
  );

  if (!session) {
    // Clean up expired sessions for this user
    await query(
      `DELETE FROM user_sessions 
       WHERE user_id = $1 AND (expires_at < NOW() OR expires_at IS NULL)`,
      [decoded.userId]
    );
    return res.status(401).json({ error: 'Invalid or expired refresh token' });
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

  // Update session with new tokens (refresh token expires in 30 days)
  await query(
    `UPDATE user_sessions 
     SET access_token = $1, refresh_token = $2, expires_at = NOW() + INTERVAL '30 days', last_active = NOW()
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
}

// Verify Handler
async function handleVerify(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.substring(7);
  const decoded = jwt.verify(token, getJwtSecret()) as { userId: string; email: string };

  // Get user from database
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

  return res.status(200).json({
    id: user.id,
    email: user.email,
    notificationPreferenceMinutes: user.notification_preference_minutes,
    proximityRadiusMiles: user.proximity_radius_miles,
  });
}

