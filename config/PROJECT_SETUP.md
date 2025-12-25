# Vercel Project Setup - Complete ✅

## Project Information

### Vercel Project
- **Project Name**: `ces-event-app`
- **Project ID**: `prj_D1dtEWmvueWYjzphrIooGaAORwBz`
- **Organization ID**: `team_qhZ9lDEojMP1tXHmN2CuUPYE`
- **Scope**: `makersdarik`
- **Status**: ✅ Linked and connected to GitHub

### Git Repository
- **URL**: `https://github.com/darikchandler-cell/ces-event-app.git`
- **Owner**: `darikchandler-cell`
- **Repo**: `ces-event-app`
- **Status**: ✅ Connected (auto-deploys on push to main)

## Environment Variables Status

### ✅ Configured (All Environments)
- `GOOGLE_MAPS_API_KEY` - Set for production, preview, and development
- `GOOGLE_PLACES_API_KEY` - Set for production, preview, and development
- `GOOGLE_CALENDAR_SERVICE_ACCOUNT` - Set for production, preview, and development

### ⚠️ Still Needed
- `GOOGLE_CALENDAR_ID` - Your Google Calendar ID (e.g., `your-email@gmail.com` or `calendar-id@group.calendar.google.com`)
- `NEON_DATABASE_URL` - Neon PostgreSQL connection string
- `JWT_SECRET` - Secret for JWT token signing
- `JWT_REFRESH_SECRET` - Secret for JWT refresh tokens

## Quick Commands

### View Project Info
```bash
cat config/vercel.json
```

### View Environment Variables
```bash
vercel env ls
```

### Add Missing Environment Variables
```bash
# Add Calendar ID
vercel env add GOOGLE_CALENDAR_ID production
vercel env add GOOGLE_CALENDAR_ID preview
vercel env add GOOGLE_CALENDAR_ID development

# Add Database URL
vercel env add NEON_DATABASE_URL production
vercel env add NEON_DATABASE_URL preview
vercel env add NEON_DATABASE_URL development

# Add JWT Secrets
vercel env add JWT_SECRET production
vercel env add JWT_REFRESH_SECRET production
# (repeat for preview and development)
```

### Deploy
```bash
# Deploy to preview
vercel deploy

# Deploy to production
vercel deploy --prod
```

### Pull Environment Variables for Local Development
```bash
cd api
vercel env pull .env.local
```

## Important Notes

⚠️ **Always use this Vercel project** - Do not create new ones. The project configuration is saved in `config/vercel.json`.

🔗 **Git Integration** - The project is connected to GitHub. Pushes to the `main` branch will trigger automatic deployments.

🔐 **Secrets** - All environment variables are encrypted in Vercel. Never commit secrets to git.

## Next Steps

1. ✅ Vercel project created and linked
2. ✅ Google Maps/Places API keys configured
3. ✅ Google Calendar service account configured
4. ⏳ Add `GOOGLE_CALENDAR_ID` environment variable
5. ⏳ Add `NEON_DATABASE_URL` environment variable
6. ⏳ Add `JWT_SECRET` and `JWT_REFRESH_SECRET` environment variables
7. ⏳ Test deployment

