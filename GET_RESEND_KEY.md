# Get Resend API Key

To complete the error reporting setup, you need a Resend API key for email notifications.

## Quick Steps

1. **Sign up/Login to Resend**
   - Go to: https://resend.com
   - Sign up for a free account (or login if you have one)

2. **Get Your API Key**
   - Once logged in, go to: https://resend.com/api-keys
   - Click "Create API Key"
   - Name it: "CES Event App Error Reporting"
   - Copy the API key (starts with `re_`)

3. **Verify Your Domain (Optional but Recommended)**
   - Go to: https://resend.com/domains
   - Add your domain (e.g., `yourdomain.com`)
   - Follow DNS verification steps
   - This allows you to send from `errors@yourdomain.com`
   - If you don't have a domain, Resend provides a test domain you can use

4. **Share the API Key**
   - Once you have the key, share it with me and I'll add it to Vercel
   - Or add it yourself using the command below

## Add API Key Manually

Once you have your Resend API key, run:

```bash
cd api
printf "your_resend_api_key_here" | vercel env add RESEND_API_KEY production
printf "your_resend_api_key_here" | vercel env add RESEND_API_KEY preview
printf "your_resend_api_key_here" | vercel env add RESEND_API_KEY development
```

## Free Tier Limits

Resend free tier includes:
- 3,000 emails/month
- 100 emails/day
- Perfect for error reporting!

## Alternative: Skip Email (GitHub Only)

If you only want GitHub issues and don't need email notifications, you can skip this step. The error reporting will still work - it just won't send emails.







