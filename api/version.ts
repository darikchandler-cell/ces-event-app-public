import type { VercelRequest, VercelResponse } from '@vercel/node';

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

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Get package.json version from environment or use default
    // In Vercel, we can't reliably read package.json at runtime in serverless functions
    // So we use the version from package.json as a fallback, or get it from env var
    const packageVersion = process.env.APP_VERSION || '1.0.0';

    // Get Vercel environment variables
    const vercelEnv = process.env.VERCEL_ENV || 'development';
    const vercelUrl = process.env.VERCEL_URL || '';
    const gitCommitSha = process.env.VERCEL_GIT_COMMIT_SHA || '';
    const gitCommitRef = process.env.VERCEL_GIT_COMMIT_REF || '';
    const gitCommitMessage = process.env.VERCEL_GIT_COMMIT_MESSAGE || '';
    const vercelDeploymentUrl = process.env.VERCEL_DEPLOYMENT_URL || '';
    const isVercel = !!process.env.VERCEL;

    // Format commit SHA (first 7 characters for short version)
    const shortSha = gitCommitSha ? gitCommitSha.substring(0, 7) : '';

    return res.status(200).json({
      version: packageVersion,
      environment: vercelEnv,
      git: {
        commitSha: gitCommitSha,
        shortSha: shortSha,
        branch: gitCommitRef,
        message: gitCommitMessage,
      },
      vercel: {
        url: vercelUrl,
        deploymentUrl: vercelDeploymentUrl,
        isVercel: isVercel,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Version endpoint error:', error);
    return res.status(500).json({ 
      error: 'Failed to get version info',
      version: '1.0.0', // Fallback version
    });
  }
}

