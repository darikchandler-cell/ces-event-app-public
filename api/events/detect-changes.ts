import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from '../utils/db';
import { sendPushNotification } from './push';

/**
 * Change detection service
 * Polls event_changes table and broadcasts to clients
 * Can be called as Vercel cron job or manually
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Allow GET for cron jobs, POST for manual trigger
  if (req.method !== 'POST' && req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Verify cron secret for GET requests
  if (req.method === 'GET') {
    const isVercelCron = req.headers['x-vercel-cron'] === '1';
    const cronSecret = req.headers['x-vercel-cron-secret'] || req.query.secret;
    const expectedSecret = process.env.CRON_SECRET;
    
    if (expectedSecret && !isVercelCron && cronSecret !== expectedSecret) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
  }

  try {
    // Get unprocessed changes from the last hour
    const changes = await query<{
      id: string;
      event_id: string;
      table_name: string;
      change_type: string;
      changed_at: Date;
    }>(
      `SELECT id, event_id, table_name, change_type, changed_at
       FROM event_changes
       WHERE processed = false
         AND changed_at > NOW() - INTERVAL '1 hour'
       ORDER BY changed_at ASC
       LIMIT 100`
    );

    if (changes.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'No new changes detected',
        processed: 0,
      });
    }

    // Group changes by type for better notifications
    const inserts = changes.filter(c => c.change_type === 'insert');
    const updates = changes.filter(c => c.change_type === 'update');
    const deletes = changes.filter(c => c.change_type === 'delete');

    // Get all unique user IDs who should be notified
    // For now, notify all active users (in future, could filter by event preferences)
    const activeUsers = await query<{ user_id: string }>(
      `SELECT DISTINCT user_id
       FROM user_sessions
       WHERE expires_at > NOW()
       ORDER BY last_active DESC
       LIMIT 1000`
    );

    const userIds = activeUsers.map(u => u.user_id);

    let pushSent = 0;
    let pushFailed = 0;

    // Send push notifications if there are significant changes
    if (userIds.length > 0 && (inserts.length > 0 || updates.length > 5 || deletes.length > 0)) {
      let title = '';
      let body = '';

      if (inserts.length > 0) {
        title = 'New Events Available';
        body = `${inserts.length} new event${inserts.length > 1 ? 's' : ''} added to the calendar`;
      } else if (updates.length > 5) {
        title = 'Events Updated';
        body = `${updates.length} events have been updated`;
      } else if (deletes.length > 0) {
        title = 'Events Removed';
        body = `${deletes.length} event${deletes.length > 1 ? 's' : ''} removed from calendar`;
      }

      if (title && body) {
        const pushResult = await sendPushNotification(
          userIds,
          title,
          body,
          {
            type: 'event-changes',
            inserts: inserts.length,
            updates: updates.length,
            deletes: deletes.length,
          }
        );
        pushSent = pushResult.sent;
        pushFailed = pushResult.failed;
      }
    }

    // Mark changes as processed
    const changeIds = changes.map(c => c.id);
    if (changeIds.length > 0) {
      await query(
        `UPDATE event_changes 
         SET processed = true 
         WHERE id = ANY($1::uuid[])`,
        [changeIds]
      );
    }

    // Clean up old processed changes (older than 24 hours)
    await query(
      `DELETE FROM event_changes 
       WHERE processed = true 
         AND changed_at < NOW() - INTERVAL '24 hours'`
    );

    return res.status(200).json({
      success: true,
      processed: changes.length,
      breakdown: {
        inserts: inserts.length,
        updates: updates.length,
        deletes: deletes.length,
      },
      notifications: {
        usersNotified: userIds.length,
        pushSent,
        pushFailed,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('[DetectChanges] Error:', error);
    return res.status(500).json({
      error: 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? error?.message : undefined,
    });
  }
}

