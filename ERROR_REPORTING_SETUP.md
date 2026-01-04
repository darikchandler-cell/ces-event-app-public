# Error Reporting Setup Guide

This application automatically detects and reports user issues and bugs to `darikchandler@gmail.com` and creates GitHub issue tickets.

## Features

- ✅ **Automatic Error Detection**: Catches errors from both mobile app and API
- ✅ **Email Notifications**: Sends detailed error reports to `darikchandler@gmail.com`
- ✅ **GitHub Issue Creation**: Automatically creates GitHub issues with full error details
- ✅ **Error Severity Classification**: Automatically categorizes errors (low, medium, high, critical)
- ✅ **Rich Context**: Includes stack traces, user info, endpoint details, and additional context

## Architecture

### Backend Components

1. **`api/utils/error-reporting.ts`**: Core error reporting service
   - Creates GitHub issues via GitHub API
   - Sends email notifications via Resend API
   - Handles error severity classification

2. **`api/utils/error-handler.ts`**: Error handler utilities
   - `withErrorReporting()`: Wraps API handlers with automatic error reporting
   - `handleError()`: Helper function for consistent error handling

3. **`api/report-error.ts`**: API endpoint for receiving error reports from mobile app

### Frontend Components

1. **`mobile/components/ErrorBoundary.tsx`**: Enhanced React error boundary
   - Catches React component errors
   - Automatically reports to backend

2. **`mobile/services/api.ts`**: Enhanced API service
   - Reports API errors (5xx server errors)
   - Reports network errors
   - Skips reporting for 4xx client errors (to avoid spam)

## Environment Variables

### Required for GitHub Integration

```bash
GITHUB_TOKEN=your_github_personal_access_token
GITHUB_OWNER=darikchandler-cell  # Optional, defaults to this
GITHUB_REPO=ces-event-app         # Optional, defaults to this
```

**How to create a GitHub Personal Access Token:**
1. Go to GitHub Settings → Developer settings → Personal access tokens → Tokens (classic)
2. Click "Generate new token (classic)"
3. Select scopes: `repo` (full control of private repositories)
4. Copy the token and add it to Vercel environment variables

### Required for Email Integration

```bash
RESEND_API_KEY=your_resend_api_key
EMAIL_FROM=errors@yourdomain.com  # Optional, defaults to errors@ces-event-app.com
ERROR_REPORT_EMAIL=darikchandler@gmail.com  # Optional, defaults to this
EMAIL_SERVICE=resend  # Optional, defaults to 'resend'
```

**How to get a Resend API Key:**
1. Sign up at https://resend.com
2. Go to API Keys section
3. Create a new API key
4. Add it to Vercel environment variables

**Alternative Email Services:**
- Currently supports Resend (recommended)
- Can be extended to support SendGrid, Mailgun, etc.

## Setup Instructions

### 1. Set Up GitHub Integration

```bash
# Add GitHub token to Vercel
cd api
vercel env add GITHUB_TOKEN
# Paste your GitHub personal access token when prompted

# Optional: Set custom owner/repo
vercel env add GITHUB_OWNER
vercel env add GITHUB_REPO
```

### 2. Set Up Email Integration

```bash
# Add Resend API key to Vercel
cd api
vercel env add RESEND_API_KEY
# Paste your Resend API key when prompted

# Optional: Set custom email addresses
vercel env add ERROR_REPORT_EMAIL
vercel env add EMAIL_FROM
```

### 3. Verify Setup

After deployment, test the error reporting:

```bash
# Test error reporting endpoint
curl -X POST https://your-api-url.vercel.app/api/report-error \
  -H "Content-Type: application/json" \
  -d '{
    "error": {
      "message": "Test error",
      "stack": "Error: Test error\n    at test.js:1:1"
    },
    "context": {
      "endpoint": "/test",
      "method": "GET"
    },
    "severity": "low",
    "source": "api"
  }'
```

You should receive:
- An email at `darikchandler@gmail.com`
- A GitHub issue in the repository

## Error Severity Levels

Errors are automatically classified:

- **Low**: Authentication/authorization errors, validation errors
- **Medium**: General application errors, API errors (4xx)
- **High**: Database errors, connection errors, API errors (5xx)
- **Critical**: Internal server errors, unhandled exceptions

## Error Report Contents

Each error report includes:

- **Error Message**: The error message
- **Stack Trace**: Full stack trace for debugging
- **Context**:
  - Endpoint (for API errors)
  - HTTP Method
  - User ID (if authenticated)
  - User Agent
  - Timestamp
- **Additional Information**: Request body, query params, headers (sanitized)

## GitHub Issue Format

Issues are automatically created with:
- Title: `[SEVERITY] Error message (truncated to 100 chars)`
- Labels: `bug`, `severity:{level}`, `source:{api|mobile}`, `auto-reported`
- Body: Full error details in markdown format

## Email Format

Emails include:
- HTML formatted error report
- Link to GitHub issue (if created)
- All error details and context

## Integration Examples

### Backend API Handler

```typescript
import { handleError } from '../utils/error-handler';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    // Your handler code
  } catch (error) {
    await handleError(error, res, {
      endpoint: '/api/your-endpoint',
      method: req.method,
      userId: decoded?.userId,
      userAgent: req.headers['user-agent'],
    });
  }
}
```

### Using Error Handler Wrapper

```typescript
import { withErrorReporting } from '../utils/error-handler';

const handler = async (req: VercelRequest, res: VercelResponse) => {
  // Your handler code
};

export default withErrorReporting(handler, {
  endpoint: '/api/your-endpoint',
});
```

## Mobile App Integration

The mobile app automatically reports:
- React component errors (via ErrorBoundary)
- API errors (5xx server errors)
- Network errors
- JSON parsing errors

No additional setup required - it's already integrated!

## Troubleshooting

### GitHub Issues Not Being Created

1. Check `GITHUB_TOKEN` is set correctly
2. Verify token has `repo` scope
3. Check GitHub API rate limits
4. Review Vercel function logs for errors

### Emails Not Being Sent

1. Check `RESEND_API_KEY` is set correctly
2. Verify Resend account is active
3. Check Resend API rate limits
4. Verify `EMAIL_FROM` domain is verified in Resend
5. Review Vercel function logs for errors

### Error Reporting Not Working

1. Check all environment variables are set
2. Verify Vercel deployment includes environment variables
3. Check Vercel function logs
4. Test the `/api/report-error` endpoint directly

## Rate Limits

- **GitHub API**: 5,000 requests/hour for authenticated requests
- **Resend**: Depends on your plan (free tier: 3,000 emails/month)

## Security Notes

- Error reports include sanitized request data (no passwords or tokens)
- User IDs are included but not sensitive user data
- Stack traces may contain file paths - ensure no sensitive paths in production
- Email service credentials are stored securely in Vercel environment variables

## Future Enhancements

Potential improvements:
- Error deduplication (prevent duplicate issues for same error)
- Error aggregation (group similar errors)
- Error analytics dashboard
- Custom error severity rules
- Integration with error tracking services (Sentry, Rollbar, etc.)







