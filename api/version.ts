import type { VercelRequest, VercelResponse } from '@vercel/node';
import { setCorsHeaders, handleCorsPreflight } from './utils/cors';
import { readFileSync } from 'fs';
import { join } from 'path';

// Read package.json version at module load time (works in Vercel)
let packageVersion = '1.0.0';
try {
  // Try to read from api/package.json first
  const apiPackagePath = join(process.cwd(), 'package.json');
  const apiPackage = JSON.parse(readFileSync(apiPackagePath, 'utf-8'));
  packageVersion = apiPackage.version || packageVersion;
} catch (error) {
  // Fallback: try to read from root package.json
  try {
    const rootPackagePath = join(process.cwd(), '..', 'package.json');
    const rootPackage = JSON.parse(readFileSync(rootPackagePath, 'utf-8'));
    packageVersion = rootPackage.version || packageVersion;
  } catch (rootError) {
    // If both fail, use env var or default
    packageVersion = process.env.APP_VERSION || process.env.npm_package_version || '1.0.0';
    console.warn('Could not read package.json, using default version:', packageVersion);
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Set CORS headers for all requests
  setCorsHeaders(req, res);

  // Handle CORS preflight
  if (handleCorsPreflight(req, res)) {
    return;
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Get Vercel environment variables (available on Vercel)
    const vercelEnv = process.env.VERCEL_ENV || process.env.NODE_ENV || 'development';
    const vercelUrl = process.env.VERCEL_URL || '';
    const gitCommitSha = process.env.VERCEL_GIT_COMMIT_SHA || process.env.GIT_COMMIT_SHA || '';
    const gitCommitRef = process.env.VERCEL_GIT_COMMIT_REF || process.env.GIT_BRANCH || '';
    const gitCommitMessage = process.env.VERCEL_GIT_COMMIT_MESSAGE || process.env.GIT_COMMIT_MESSAGE || '';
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
      version: packageVersion, // Use the package version we read
    });
  }
}

