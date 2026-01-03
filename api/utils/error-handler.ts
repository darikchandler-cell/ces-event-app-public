/**
 * Error Handler Wrapper
 * Wraps API handlers to automatically report errors
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { reportError } from './error-reporting';

type ApiHandler = (req: VercelRequest, res: VercelResponse) => Promise<void> | void;

/**
 * Wraps an API handler with automatic error reporting
 */
export function withErrorReporting(
  handler: ApiHandler,
  options?: {
    endpoint?: string;
    skipReporting?: (error: unknown) => boolean;
  }
): ApiHandler {
  return async (req: VercelRequest, res: VercelResponse) => {
    try {
      await handler(req, res);
    } catch (error) {
      // Skip reporting for certain errors (e.g., validation errors)
      if (options?.skipReporting && options.skipReporting(error)) {
        throw error;
      }

      // Extract user ID if available
      let userId: string | undefined;
      try {
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
          // Try to decode JWT to get userId (without verification for error reporting)
          const token = authHeader.substring(7);
          const payload = JSON.parse(
            Buffer.from(token.split('.')[1], 'base64').toString()
          );
          userId = payload.userId;
        }
      } catch {
        // Ignore errors in extracting userId
      }

      // Report the error asynchronously (don't wait for it)
      reportError({
        error: error instanceof Error ? error : String(error),
        context: {
          endpoint: options?.endpoint || req.url,
          method: req.method,
          userId,
          userAgent: req.headers['user-agent'],
          additionalInfo: {
            body: req.body,
            query: req.query,
            headers: {
              'content-type': req.headers['content-type'],
              'accept': req.headers['accept'],
            },
          },
        },
        severity: 'high',
        source: 'api',
      }).catch((reportError) => {
        // Silently fail error reporting to avoid infinite loops
        console.error('Failed to report error:', reportError);
      });

      // Re-throw the error to be handled by the original handler
      throw error;
    }
  };
}

/**
 * Helper to create error response with optional reporting
 */
export async function handleError(
  error: unknown,
  res: VercelResponse,
  options?: {
    statusCode?: number;
    endpoint?: string;
    method?: string;
    userId?: string;
    userAgent?: string;
    skipReporting?: boolean;
  }
): Promise<void> {
  const statusCode = options?.statusCode || 500;
  const errorMessage = error instanceof Error ? error.message : 'Internal server error';

  // Report error if not skipped
  if (!options?.skipReporting) {
    reportError({
      error: error instanceof Error ? error : String(error),
      context: {
        endpoint: options?.endpoint,
        method: options?.method,
        userId: options?.userId,
        userAgent: options?.userAgent,
        additionalInfo: {
          statusCode,
        },
      },
      severity: statusCode >= 500 ? 'high' : 'medium',
      source: 'api',
    }).catch((reportError) => {
      console.error('Failed to report error:', reportError);
    });
  }

  // Send error response
  res.status(statusCode).json({
    error: errorMessage,
    ...(process.env.NODE_ENV === 'development' && {
      details: error instanceof Error ? error.stack : String(error),
    }),
  });
}






