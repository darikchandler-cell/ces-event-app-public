import type { VercelRequest, VercelResponse } from '@vercel/node';
import { queryOne } from '../utils/db';
import accessCodes from '../../config/access-codes.json';

// Type assertion for JSON import
const typedAccessCodes = accessCodes as { activeCodes: string[]; revokedCodes: string[]; notes?: string };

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
  } catch (error) {
    console.error('Verify code error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

