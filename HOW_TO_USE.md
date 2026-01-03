# 📱 How to Use the App

## Option 1: Web Browser (Easiest - Start Here!)

### Quick Start in Browser

```bash
cd mobile
npm start
```

Then:
1. Press **`w`** when Expo starts
2. Browser will open automatically at `http://localhost:8081`
3. App runs in your browser!

**Or directly:**
```bash
cd mobile
npm run web
```

### Using Production API (Recommended)

The app will automatically use the production API that's already deployed!

**Production API**: `https://ces-event-app-makersdarik.vercel.app/api`

## Option 2: On Your Phone (Expo Go App)

### Step 1: Install Expo Go
- **iOS**: Download from [App Store](https://apps.apple.com/app/expo-go/id982107779)
- **Android**: Download from [Google Play](https://play.google.com/store/apps/details?id=host.exp.exponent)

### Step 2: Start the App
```bash
cd mobile
npm start
```

### Step 3: Connect Your Phone
1. Make sure your phone and computer are on the **same WiFi network**
2. When Expo starts, you'll see a QR code
3. **iOS**: Open Camera app → Scan QR code → Opens in Expo Go
4. **Android**: Open Expo Go app → Tap "Scan QR code" → Scan the code

### Alternative: Use Tunnel (If not on same WiFi)
```bash
cd mobile
npx expo start --tunnel
```
This creates a tunnel so you can connect from anywhere!

## Option 3: Deploy Web Version (For Public Access)

### Deploy to Vercel (Recommended)

```bash
cd mobile
npx expo export:web
npx serve dist
```

Or deploy to Vercel:
```bash
# Install Vercel CLI if needed
npm i -g vercel

# Deploy
cd mobile
npx expo export:web
vercel --prod
```

### Deploy to Expo (Easiest)

```bash
cd mobile
npx expo publish --web
```

This will give you a public URL you can share!

## 🚀 Quick Start Commands

### Web Browser (Fastest)
```bash
cd mobile
npm run web
```

### Phone (Expo Go)
```bash
cd mobile
npm start
# Then scan QR code with Expo Go app
```

### Both (API + Mobile)
```bash
# Terminal 1: API (optional - production API is already running)
cd api
vercel dev --listen 3000

# Terminal 2: Mobile App
cd mobile
npm start
```

## 📋 What You'll See

### Web Browser
- Full app interface in your browser
- All features work (maps, events, routes)
- Perfect for testing and demos

### Phone (Expo Go)
- Native mobile experience
- Location services work
- Push notifications work
- Full app functionality

## 🔧 Configuration

The app is already configured to use the production API:
- **API URL**: `https://ces-event-app-makersdarik.vercel.app/api`
- **Google Maps**: API keys configured
- **All integrations**: Ready to go

## ⚡ Troubleshooting

### Web Browser Not Opening?
```bash
# Manually open
open http://localhost:8081
# Or
http://localhost:8081
```

### Phone Can't Connect?
1. Check both devices are on same WiFi
2. Try tunnel mode: `npx expo start --tunnel`
3. Check firewall isn't blocking port 8081

### API Connection Issues?
- The app uses production API by default
- No local API needed unless testing changes
- Production API is already live and working!

## 🎯 Recommended: Start with Web Browser

**Easiest way to test everything:**
```bash
cd mobile
npm run web
```

This opens the app in your browser immediately - perfect for quick testing and demos!





