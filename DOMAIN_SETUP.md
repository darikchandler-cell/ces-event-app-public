# 🌐 Domain Setup: go.thecesbible.com

## Configuration Complete

### ✅ Vercel Configuration
- **Domain**: `go.thecesbible.com` (already in Vercel)
- **Build Command**: Exports Expo web build to `public/` directory
- **Output Directory**: `public` (serves the web app)
- **Rewrites**: 
  - `/api/*` → API endpoints
  - `/*` → Web app (index.html)

### ✅ Mobile App Web Configuration
- **Web Export**: Configured in `app.json`
- **Output**: Static files
- **Bundler**: Metro
- **Responsive**: Already handles mobile/desktop via React Native Web

## Next Steps

### 1. Add Domain to Vercel Project

```bash
cd /Users/workstationa/Library/CloudStorage/OneDrive-Personal/Cursor/ces-event-app
vercel domains add go.thecesbible.com
```

Or via Vercel Dashboard:
1. Go to: https://vercel.com/makersdarik/ces-event-app/settings/domains
2. Add domain: `go.thecesbible.com`
3. Follow DNS configuration instructions

### 2. Deploy to Production

```bash
# Build and deploy
git add .
git commit -m "Configure go.thecesbible.com for web deployment"
git push origin main
```

Vercel will automatically:
- Build the mobile app for web
- Export to `public/` directory
- Serve at `go.thecesbible.com`

### 3. Verify Deployment

After deployment:
- Visit: `https://go.thecesbible.com`
- Should show the mobile app running in browser
- Responsive on mobile and desktop

## Responsive Design

The app is already responsive because:
- ✅ Uses React Native Web (responsive by default)
- ✅ Platform detection for mobile vs web
- ✅ Responsive layouts in components
- ✅ Viewport meta tags (handled by Expo)

## Current Setup

- **API**: Served at `/api/*` (existing serverless functions)
- **Web App**: Served at `/*` (Expo web export)
- **Domain**: `go.thecesbible.com` (to be configured in Vercel)

## Summary

✅ **Vercel Config**: Updated to build and serve web app  
✅ **Mobile Config**: Web export configured  
✅ **Responsive**: Already handled by React Native Web  
✅ **Next**: Add domain in Vercel and deploy  

Once you add the domain in Vercel and deploy, `go.thecesbible.com` will serve your mobile app as a responsive web application!


