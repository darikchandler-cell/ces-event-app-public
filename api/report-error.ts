/**
 * API Endpoint for receiving error reports from frontend
 * POST /api/report-error
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { reportError, extractErrorDetails } from './utils/error-reporting';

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
    const {
      error,
      context,
      severity,
      source = 'mobile',
    } = req.body;

    if (!error) {
      return res.status(400).json({ error: 'Error details are required' });
    }

    // Extract error details
    const errorDetails = extractErrorDetails(error);
    
    // Prepare error report
    const errorReport = {
      error: errorDetails.message,
      context: {
        ...context,
        stack: errorDetails.stack || context?.stack,
        timestamp: new Date().toISOString(),
        userAgent: req.headers['user-agent'],
        additionalInfo: {
          ...context?.additionalInfo,
          errorName: errorDetails.name,
        },
      },
      severity: severity || 'medium',
      source: source || 'mobile',
    };

    // Report the error
    const result = await reportError(errorReport);

    return res.status(200).json({
      success: true,
      githubIssueNumber: result.githubIssueNumber,
      emailSent: result.emailSent,
    });
  } catch (error) {
    console.error('Error in report-error endpoint:', error);
    // Don't report errors from the error reporting endpoint to avoid loops
    return res.status(500).json({ 
      error: 'Failed to process error report',
      // Only include details in development
      ...(process.env.NODE_ENV === 'development' && { details: String(error) }),
    });
  }
}





