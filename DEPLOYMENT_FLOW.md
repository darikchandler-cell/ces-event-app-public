# Vercel Deployment Flow - Production Configuration

## Production Branch Configuration

### Default Behavior
Vercel automatically deploys the `main` branch to **Production** by default. This is the standard behavior and requires no additional configuration.

### Branch-to-Environment Mapping
- **`main` branch** → **Production** deployment
- **All other branches** → **Preview** deployment
- **Pull Requests** → **Preview** deployment

### Current Configuration
- **Production Branch**: `main`
- **Production URL**: `https://go.thecesbible.com`
- **Project**: `ces-event-app` (prj_D1dtEWmvueWYjzphrIooGaAORwBz)
- **Organization**: `makersdarik`

## Deployment Process

### Automatic Deployment
1. **Push to `main` branch** → Triggers automatic production deployment
2. **Vercel builds** the project using `vercel.json` configuration
3. **Deployment is marked as "Production"** automatically
4. **Production domain** (`go.thecesbible.com`) is updated to point to the new deployment

### Manual Deployment
```bash
# Deploy to production explicitly
vercel deploy --prod

# Deploy to preview (for testing)
vercel deploy
```

## Verification Checklist

### Before Deployment
- [ ] Verify you're on `main` branch: `git branch`
- [ ] Check for uncommitted changes: `git status`
- [ ] Verify environment variables are set: `vercel env ls production`
- [ ] Test TypeScript compilation: `cd api && npx tsc --noEmit --skipLibCheck`

### After Deployment
- [ ] Check deployment status: `vercel ls --prod`
- [ ] Verify deployment is marked as "Production" (not "Preview")
- [ ] Test production API: `curl https://go.thecesbible.com/api/calendar/diagnostic`
- [ ] Verify events are returned: Check `totalEvents` in response
- [ ] Test calendar sync: Verify cron job is running
- [ ] Check production domain: `curl https://go.thecesbible.com`

## Environment Variables

### Production-Only Variables
All environment variables are correctly scoped to Production:
- `GOOGLE_CALENDAR_ID` - Production
- `GOOGLE_CALENDAR_ID_2` - Production
- `GOOGLE_CALENDAR_SERVICE_ACCOUNT` - Production
- `NEON_DATABASE_URL` - Production
- `JWT_SECRET` - Production
- `JWT_REFRESH_SECRET` - Production
- `GOOGLE_MAPS_API_KEY` - Production
- `GOOGLE_PLACES_API_KEY` - Production

### Verification
```bash
# List all production environment variables
vercel env ls production
```

## Production vs Preview

### Production Deployments
- **Source**: `main` branch
- **URL**: `https://go.thecesbible.com`
- **Environment**: Production
- **Database**: Production database (NEON_DATABASE_URL)
- **Auto-deploy**: Enabled

### Preview Deployments
- **Source**: Non-main branches, pull requests
- **URL**: `https://ces-event-app-<hash>-makersdarik.vercel.app`
- **Environment**: Preview
- **Database**: Same production database (shared)
- **Auto-deploy**: Enabled

## Troubleshooting

### Issue: Deployment marked as Preview instead of Production
**Solution**: Ensure you're pushing to `main` branch. Vercel automatically marks `main` branch deployments as Production.

### Issue: Production domain not updating
**Solution**: 
1. Check deployment status: `vercel ls --prod`
2. Verify domain assignment: `vercel domains ls`
3. Wait a few minutes for DNS propagation

### Issue: Environment variables not available
**Solution**:
1. Verify variables are set: `vercel env ls production`
2. Ensure variables are scoped to "Production" environment
3. Redeploy after adding variables: `vercel deploy --prod`

## Current Status

✅ **Production Branch**: `main`  
✅ **Production URL**: `https://go.thecesbible.com`  
✅ **Latest Deployment**: Production (Ready)  
✅ **Environment Variables**: All set for Production  
✅ **Auto-deploy**: Enabled for `main` branch  
✅ **Calendar Sync**: Working (166 events)  

## Important Notes

1. **Never deploy preview to production manually** - Always use `main` branch
2. **Environment variables are production-scoped** - They won't leak to preview deployments
3. **Production domain is automatically updated** - No manual configuration needed
4. **Each `main` branch push creates a new production deployment** - Old deployments are kept for rollback

