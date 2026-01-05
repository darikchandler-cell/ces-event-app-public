import type { VercelRequest, VercelResponse } from '@vercel/node';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../utils/auth';
import { setCorsHeaders, handleCorsPreflight } from '../utils/cors';
import { query, queryOne } from '../utils/db';

const EXPO_PUSH_API_URL = process.env.EXPO_PUSH_API_URL || 'https://exp.host/--/api/v2/push/send';
const EXPO_ACCESS_TOKEN = process.env.EXPO_ACCESS_TOKEN;

/**
 * Register a push token for a user
 */
async function handleRegister(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.substring(7);
  let decoded: { userId: string };
  
  try {
    decoded = jwt.verify(token, getJwtSecret()) as { userId: string };
  } catch (jwtError: any) {
    return res.status(401).json({ 
      error: 'Invalid or expired token',
      details: jwtError.message
    });
  }

  const { expoPushToken, deviceId, platform } = req.body;

  if (!expoPushToken || typeof expoPushToken !== 'string') {
    return res.status(400).json({ error: 'expoPushToken is required and must be a string' });
  }

  if (!platform || !['ios', 'android', 'web'].includes(platform)) {
    return res.status(400).json({ error: 'platform must be ios, android, or web' });
  }

  // Validate Expo push token format
  if (!expoPushToken.startsWith('ExponentPushToken[') && !expoPushToken.startsWith('ExpoPushToken[')) {
    return res.status(400).json({ error: 'Invalid Expo push token format' });
  }

  try {
    // Deactivate existing tokens for this device
    if (deviceId) {
      await query(
        'UPDATE user_push_tokens SET is_active = false WHERE user_id = $1 AND device_id = $2',
        [decoded.userId, deviceId]
      );
    }

    // Check if token already exists
    const existing = await queryOne<{ id: string }>(
      'SELECT id FROM user_push_tokens WHERE user_id = $1 AND expo_push_token = $2',
      [decoded.userId, expoPushToken]
    );

    if (existing) {
      // Reactivate and update
      await query(
        'UPDATE user_push_tokens SET is_active = true, device_id = $1, platform = $2, last_used_at = NOW() WHERE id = $3',
        [deviceId || null, platform, existing.id]
      );
    } else {
      // Insert new token
      await query(
        `INSERT INTO user_push_tokens (user_id, expo_push_token, device_id, platform, is_active)
         VALUES ($1, $2, $3, $4, true)`,
        [decoded.userId, expoPushToken, deviceId || null, platform]
      );
    }

    return res.status(200).json({ success: true, message: 'Push token registered' });
  } catch (error: any) {
    console.error('[Push] Error registering token:', error);
    return res.status(500).json({ error: 'Failed to register push token' });
  }
}

/**
 * Send push notification to users
 * Internal endpoint - called by change detection service
 */
async function sendPushNotification(
  userIds: string[],
  title: string,
  body: string,
  data?: Record<string, any>
): Promise<{ sent: number; failed: number }> {
  if (userIds.length === 0) {
    return { sent: 0, failed: 0 };
  }

  // Get active push tokens for users
  const tokens = await query<{
    expo_push_token: string;
    platform: string;
  }>(
    `SELECT DISTINCT expo_push_token, platform
     FROM user_push_tokens
     WHERE user_id = ANY($1::uuid[])
       AND is_active = true`,
    [userIds]
  );

  if (tokens.length === 0) {
    return { sent: 0, failed: 0 };
  }

  // Prepare push messages
  const messages = tokens.map(token => ({
    to: token.expo_push_token,
    sound: 'default',
    title,
    body,
    data: data || {},
    priority: 'high',
    channelId: 'default',
  }));

  // Send in batches of 100 (Expo limit)
  const batchSize = 100;
  let sent = 0;
  let failed = 0;

  for (let i = 0; i < messages.length; i += batchSize) {
    const batch = messages.slice(i, i + batchSize);
    
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      
      if (EXPO_ACCESS_TOKEN) {
        headers['Authorization'] = `Bearer ${EXPO_ACCESS_TOKEN}`;
      }

      const response = await fetch(EXPO_PUSH_API_URL, {
        method: 'POST',
        headers,
        body: JSON.stringify(batch),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`[Push] Expo API error: ${response.status} - ${errorText}`);
        failed += batch.length;
        continue;
      }

      const result = await response.json() as {
        data?: Array<{
          status: string;
          to?: string;
          message?: string;
        }>;
      };
      
      // Check for errors in response
      if (result.data) {
        for (const item of result.data) {
          if (item.status === 'ok') {
            sent++;
          } else {
            failed++;
            console.error(`[Push] Failed to send to ${item.to}: ${item.message || 'Unknown error'}`);
          }
        }
      }
    } catch (error: any) {
      console.error(`[Push] Error sending batch:`, error);
      failed += batch.length;
    }
  }

  return { sent, failed };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCorsHeaders(req, res);

  if (handleCorsPreflight(req, res)) {
    return;
  }

  const action = req.query.action as string || 'register';

  try {
    switch (action) {
      case 'register':
        return await handleRegister(req, res);
      default:
        return res.status(404).json({ error: `Action '${action}' not found` });
    }
  } catch (error: any) {
    console.error(`[Push] Error:`, error);
    return res.status(500).json({ 
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? error?.message : undefined
    });
  }
}

// Export for use in other modules
export { sendPushNotification };

