# How to Run Locally

## ✅ Recommended: Separate Terminals

For the best experience, use two separate terminals:

### Terminal 1: API Server
```bash
./start-api.sh
```

Or manually:
```bash
vercel dev --listen 3000 --yes
```

The API will be available at: `http://localhost:3000/api`

### Terminal 2: Mobile App
```bash
./start-mobile.sh
```

Or manually:
```bash
cd mobile
npm start
```

Then:
- Press `i` for iOS simulator
- Press `a` for Android emulator
- Scan QR code with Expo Go app

## Alternative: Automated Start

If you want to start both in one command:

```bash
./start-local.sh
```

**Note:** This starts the API in the background and may take 10-20 seconds to be ready.

## Troubleshooting

### API Not Starting

1. **Check if port 3000 is in use:**
   ```bash
   lsof -ti:3000
   # If something is running, kill it:
   lsof -ti:3000 | xargs kill -9
   ```

2. **Check API logs:**
   ```bash
   tail -f logs/api.log
   ```

3. **Verify environment:**
   ```bash
   ./scripts/verify-local-setup.sh
   ```

4. **Test API manually:**
   ```bash
   vercel dev --listen 3000 --yes
   ```
   Then in another terminal:
   ```bash
   curl http://localhost:3000/api/version
   ```

### Mobile App Not Connecting

1. **Verify API is running:**
   ```bash
   curl http://localhost:3000/api/version
   ```

2. **Check mobile/.env:**
   ```bash
   cat mobile/.env | grep EXPO_PUBLIC_API_URL
   ```
   Should be: `EXPO_PUBLIC_API_URL=http://localhost:3000/api`

3. **For physical devices:**
   - Use your computer's IP address instead of localhost
   - Find IP: `ifconfig | grep "inet " | grep -v 127.0.0.1`
   - Update mobile/.env: `EXPO_PUBLIC_API_URL=http://YOUR_IP:3000/api`

### Build Errors

If you see build errors about "public" directory:

1. The root `vercel.json` is for production deployment
2. For local dev, Vercel automatically detects `api/` functions
3. The build command in vercel.json is only used for production

### Common Issues

**"Port 3000 already in use"**
- Kill the process: `lsof -ti:3000 | xargs kill -9`

**"API failed to start"**
- Check logs: `tail -f logs/api.log`
- Verify .env.local exists: `ls api/.env.local`
- Try manual start: `cd api && vercel dev --listen 3000`

**"Mobile app can't connect to API"**
- Ensure API is running first
- Check mobile/.env has correct URL
- For emulators, Android uses `10.0.2.2` instead of `localhost`

## Quick Test

Test that everything works:

```bash
# Terminal 1
./start-api.sh

# Terminal 2 (wait for API to be ready)
curl http://localhost:3000/api/auth/verify-code \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{"code":"CES2025"}'
```

Expected response: `{"valid":true}`

## Scripts Available

- `./start-api.sh` - Start API only
- `./start-mobile.sh` - Start mobile only  
- `./start-local.sh` - Start both (automated)
- `./scripts/verify-local-setup.sh` - Verify setup
- `./scripts/test-local-complete.sh` - Full test suite

