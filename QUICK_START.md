# Quick Start Guide

## ✅ Services Are Running!

### API Server
- **Status**: ✅ Running
- **URL**: http://localhost:3000
- **Test**: 
  ```bash
  curl http://localhost:3000/api/auth/verify-code \
    -X POST \
    -H "Content-Type: application/json" \
    -d '{"code":"CES2025A"}'
  ```

### Mobile App
- **Status**: Check if Expo is running
- **Start**: 
  ```bash
  cd mobile
  npm start
  ```
- **Access**: 
  - Press `i` for iOS simulator
  - Press `a` for Android emulator
  - Scan QR code with Expo Go app on your phone

## Manual Start (if needed)

### Start API:
```bash
cd api
vercel dev
# Or from root:
vercel dev --listen 3000
```

### Start Mobile:
```bash
cd mobile
npm start
```

## Troubleshooting

### API Not Working
1. Check logs: `tail -f logs/api.log`
2. Verify .env file exists in root: `ls -la .env`
3. Restart: `pkill -f "vercel dev" && vercel dev --listen 3000`

### Mobile Not Starting
1. Kill existing Expo: `pkill -f expo`
2. Start fresh: `cd mobile && npm start`
3. If port conflict: Expo will ask to use different port

## Current Status

- ✅ Environment files configured
- ✅ Dependencies installed
- ✅ Database connected
- ✅ API server running
- ⏳ Mobile app: Start with `cd mobile && npm start`


