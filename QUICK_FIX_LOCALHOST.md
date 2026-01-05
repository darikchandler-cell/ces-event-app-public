# Quick Fix: Start Localhost API Server

## The Problem
The API server is not running, causing `ERR_CONNECTION_REFUSED` errors.

## Solution: Start the API Server

### Option 1: Use the Start Script (Recommended)
```bash
./start-api.sh
```

This will:
- Kill any existing process on port 3000
- Move the `public/` directory temporarily (to prevent it from intercepting API routes)
- Start the Vercel dev server on port 3000
- Restore the `public/` directory when you stop the server (Ctrl+C)

### Option 2: Manual Start
```bash
# From project root
vercel dev --listen 3000 --yes
```

### Option 3: If Vercel Dev Times Out
If you see "Detecting port timed out" errors:

1. **Update Vercel CLI:**
   ```bash
   npm install -g vercel@latest
   ```

2. **Try running from api directory:**
   ```bash
   cd api
   vercel dev --listen 3000 --yes
   ```

3. **Or use environment variable:**
   ```bash
   export VERCEL_DEV_PORT=3000
   vercel dev --listen 3000 --yes
   ```

## Verify It's Working

Once the server starts, test it:
```bash
curl http://localhost:3000/api/version
```

Should return JSON with version info.

## Expected Output

When the server starts successfully, you should see:
```
🚀 Starting API Server...
📦 Temporarily moving public/ directory...
📡 Starting Vercel dev server...
   API will be available at: http://localhost:3000/api
```

Then your frontend at `http://localhost:5173` should be able to connect to the API.

## Troubleshooting

### Port 3000 Already in Use
```bash
lsof -ti:3000 | xargs kill -9
```

### Vercel CLI Not Found
```bash
npm install -g vercel
```

### Missing Environment Variables
```bash
cd api
vercel env pull .env.local
```

### Still Getting Connection Refused
1. Make sure the server is actually running (check the terminal)
2. Wait 10-20 seconds after starting (Vercel dev takes time to initialize)
3. Check `logs/api-startup.log` for errors

