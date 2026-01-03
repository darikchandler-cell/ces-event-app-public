# Local Development Fix

## Issue
The app was not running locally due to Vercel configuration issues.

## Root Cause
1. **TypeScript config errors**: Missing type definitions causing build errors
2. **Vercel dev configuration**: Running `vercel dev` from `api/` directory was looking for a "public" directory due to root vercel.json configuration

## Fixes Applied

### 1. Fixed TypeScript Configuration
- Removed `jest` from types in `api/tsconfig.json` (only `node` types needed)
- This prevents TypeScript errors during build

### 2. Updated Start Script
- Modified `start-local.sh` to run `vercel dev` from project root
- Vercel automatically detects `api/` directory as serverless functions when run from root

### 3. Created Dedicated API Start Script
- New script: `scripts/start-api-local.sh`
- Properly handles port conflicts
- Validates environment setup

## How to Run Locally Now

### Option 1: Use Updated Start Script
```bash
./start-local.sh
```

### Option 2: Manual Start (Recommended)

**Terminal 1 - API:**
```bash
# From project root
vercel dev --listen 3000
```

**Terminal 2 - Mobile:**
```bash
cd mobile
npm start
```

### Option 3: Use Dedicated API Script
```bash
./scripts/start-api-local.sh
```

## Testing

After starting the API, test it:
```bash
curl http://localhost:3000/api/auth/verify-code \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{"code":"CES2025"}'
```

Expected response:
```json
{"valid": true}
```

## Important Notes

1. **Always run `vercel dev` from project root**, not from `api/` directory
2. Vercel automatically detects TypeScript files in `api/` as serverless functions
3. The root `vercel.json` is for production deployment - it doesn't affect local dev
4. API endpoints are available at `http://localhost:3000/api/*`

## Verification

Run the verification script to check setup:
```bash
./scripts/verify-local-setup.sh
```

All checks should pass before starting the app.

