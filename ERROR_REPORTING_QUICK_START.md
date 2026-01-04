# Error Reporting - Quick Start

## What It Does

Automatically detects user issues and bugs, then:
1. 📧 Sends email to `darikchandler@gmail.com`
2. 🐛 Creates GitHub issue ticket
3. 📊 Includes full error details, stack traces, and context

## Quick Setup (5 minutes)

### 1. Get GitHub Token
```bash
# Go to: https://github.com/settings/tokens
# Click "Generate new token (classic)"
# Select scope: "repo"
# Copy the token
```

### 2. Get Resend API Key
```bash
# Sign up at: https://resend.com
# Go to API Keys section
# Create new API key
# Copy the key
```

### 3. Add to Vercel
```bash
cd api

# Add GitHub token
vercel env add GITHUB_TOKEN
# Paste your token when prompted

# Add Resend API key
vercel env add RESEND_API_KEY
# Paste your key when prompted

# Optional: Set email address (defaults to darikchandler@gmail.com)
vercel env add ERROR_REPORT_EMAIL
# Enter: darikchandler@gmail.com
```

### 4. Deploy
```bash
vercel deploy --prod
```

## That's It! 🎉

Errors will now automatically:
- Create GitHub issues in `darikchandler-cell/ces-event-app`
- Send emails to `darikchandler@gmail.com`

## Test It

```bash
curl -X POST https://your-api-url.vercel.app/api/report-error \
  -H "Content-Type: application/json" \
  -d '{"error":{"message":"Test error"},"severity":"low","source":"api"}'
```

Check your email and GitHub issues!

## What Gets Reported

✅ React component errors (mobile app)
✅ API server errors (5xx)
✅ Network errors
✅ Database errors
✅ Any unhandled exceptions

❌ Client errors (4xx) - not reported to avoid spam

## Full Documentation

See [ERROR_REPORTING_SETUP.md](./ERROR_REPORTING_SETUP.md) for complete details.







