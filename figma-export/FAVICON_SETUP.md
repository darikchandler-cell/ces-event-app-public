# Favicon Setup ✅

## Overview
The favicon uses the CES Navigator logo from the MobileLayout header component. The logo is the same image displayed in the header button (the CB Bible icon).

## Files Created

### Web App (figma-export)
- `public/logo.png` - Source logo image (2084x2118)
- `public/favicon.png` - 32x32 PNG (primary favicon)
- `public/favicon-16x16.png` - 16x16 PNG (small browsers)
- `public/favicon-48x48.png` - 48x48 PNG (Windows)
- `public/favicon-64x64.png` - 64x64 PNG
- `public/favicon-128x128.png` - 128x128 PNG
- `public/favicon-256x256.png` - 256x256 PNG (Apple touch icon)

### Mobile App
- `mobile/assets/favicon.png` - 32x32 PNG (used by Expo web)

## Configuration

### HTML (figma-export/index.html)
All favicon sizes are linked in the HTML head:
```html
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon.png" />
<link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png" />
<link rel="icon" type="image/png" sizes="64x64" href="/favicon-64x64.png" />
<link rel="icon" type="image/png" sizes="128x128" href="/favicon-128x128.png" />
<link rel="icon" type="image/png" sizes="256x256" href="/favicon-256x256.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/favicon-256x256.png" />
<link rel="shortcut icon" href="/favicon.png" />
```

### Mobile App (mobile/app.json)
```json
"web": {
  "favicon": "./assets/favicon.png"
}
```

## Design
- **Source**: CES Navigator logo from `src/assets/701ba633f5b64b9f3ecc3834da078f839c192663.png`
- **Location**: MobileLayout header button (38x38px)
- **Style**: White background with logo centered
- **Matches**: The logo button in the MobileLayout component header

## Regenerating Favicons

If you need to regenerate the PNG files from the SVG:

```bash
cd figma-export
npm run generate-favicon
```

This requires `sharp` to be installed (already in devDependencies).

## Deployment

### Local Development
- Vite automatically serves files from `public/` directory
- Favicons are available at `/favicon.svg`, `/favicon.png`, etc.

### Vercel Deployment
- Files in `public/` are automatically copied to `dist/` during build
- Favicons will be available at the root of the deployed site

### Mobile App
- Favicon is included in the Expo web build
- Used when running `npm run web` or deploying to Expo

## Verification

✅ All favicon files created and in correct locations
✅ HTML updated with all favicon links
✅ Mobile app favicon copied to assets
✅ Build process includes favicon files
✅ Multiple sizes for different use cases

