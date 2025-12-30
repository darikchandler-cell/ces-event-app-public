# Running Status

## Services Started

### ✅ API Server
- **Status**: Running in background
- **URL**: http://localhost:3000
- **Logs**: `logs/api.log`
- **PID**: Check with `ps aux | grep vercel`

### ✅ Mobile App (Expo)
- **Status**: Starting
- **Command**: `npm start` in `mobile/` directory
- **Output**: Check terminal for QR code and connection info

## How to Access

### API Endpoints
- Base URL: `http://localhost:3000/api`
- Example: `http://localhost:3000/api/auth/verify-code`

### Mobile App
1. **iOS Simulator**: Press `i` in the Expo terminal
2. **Android Emulator**: Press `a` in the Expo terminal  
3. **Physical Device**: 
   - Install Expo Go app
   - Scan QR code from terminal
   - Or use the connection URL shown

## Troubleshooting

### API Not Responding
```bash
# Check if running
ps aux | grep vercel

# Check logs
tail -f logs/api.log

# Restart API
pkill -f "vercel dev"
cd /Users/workstationa/Library/CloudStorage/OneDrive-Personal/Cursor/ces-event-app
vercel dev --listen 3000 > logs/api.log 2>&1 &
```

### Mobile App Not Starting
```bash
# Check if running
ps aux | grep expo

# Restart mobile app
cd mobile
npm start
```

### Environment Variables
- Root `.env` file created from `api/.env.local`
- Mobile `.env` file exists in `mobile/` directory
- All required variables are configured

## Next Steps

1. **Test API**: 
   ```bash
   curl http://localhost:3000/api/auth/verify-code \
     -X POST \
     -H "Content-Type: application/json" \
     -d '{"code":"CES2025A"}'
   ```

2. **Open Mobile App**:
   - Use Expo Go app on your phone
   - Or press `i`/`a` for simulator/emulator

3. **View Logs**:
   - API: `tail -f logs/api.log`
   - Mobile: Check the terminal running `npm start`


