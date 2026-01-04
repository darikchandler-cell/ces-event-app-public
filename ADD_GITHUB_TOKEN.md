# Add GitHub Token to Vercel

Your GitHub token has been provided. Here are the ways to add it:

## Option 1: Via Vercel Dashboard (Recommended - Easiest)

1. Go to: https://vercel.com/makersdarik/ces-event-app/settings/environment-variables
2. Click "Add New"
3. Name: `GITHUB_TOKEN`
4. Value: `REDACTED_GITHUB_TOKEN`
5. Select environments: Production, Preview, Development
6. Click "Save"

## Option 2: Via Vercel CLI

```bash
cd api

# Link project if not already linked
vercel link --yes

# Add the token
echo "REDACTED_GITHUB_TOKEN" | vercel env add GITHUB_TOKEN production
echo "REDACTED_GITHUB_TOKEN" | vercel env add GITHUB_TOKEN preview
echo "REDACTED_GITHUB_TOKEN" | vercel env add GITHUB_TOKEN development
```

## Option 3: Use the Setup Script

```bash
# Run the interactive setup script
./scripts/setup-error-reporting.sh
# When prompted for GitHub token, paste: REDACTED_GITHUB_TOKEN
```

## Verify Setup

After adding the token, verify it's set:

```bash
cd api
vercel env ls
```

You should see `GITHUB_TOKEN` listed.

## Next Steps

1. ✅ Add GitHub token (you're doing this now)
2. ⏭️  Add Resend API key (for email notifications)
   - Sign up at https://resend.com
   - Get API key from dashboard
   - Add via Vercel dashboard or CLI
3. 🚀 Deploy: `cd api && vercel deploy --prod`

## Security Note

⚠️ **Important**: This token is now visible in this file. After adding it to Vercel, you may want to:
- Delete this file or remove the token from it
- Regenerate the token if it was exposed

The token is stored securely in Vercel's environment variables and won't be exposed in your code.







