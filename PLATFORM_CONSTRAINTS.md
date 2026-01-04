# Platform Constraints & Rules

## ⚠️ CRITICAL: Read This BEFORE Building

This document defines the **hard limits and rules** for Vercel and Expo that must be followed from the start.

---

## 🔴 VERCEL HARD LIMITS

### Serverless Functions
| Plan | Max Functions | Execution Time | Memory |
|------|---------------|----------------|--------|
| Hobby (Free) | **12** | 10 seconds | 1024 MB |
| Pro ($20/mo) | Unlimited | 60s (up to 300s) | 1024 MB |
| Enterprise | Unlimited | 900 seconds | 3008 MB |

### Build Limits
- **Build time**: 45 minutes max
- **Build memory**: 8192 MB (Hobby/Pro)
- **Deployments**: 100/day (Hobby), unlimited (Pro+)

### Function Rules
1. **One file = One function** (in `/api` directory)
2. **Dynamic routes**: Use `[param].ts` syntax
3. **File size**: Max 50MB per function
4. **Cold starts**: First request slower (~100-500ms)

---

## 🔴 EXPO HARD LIMITS

### App Configuration
- **app.json**: Required, must be valid JSON
- **EAS Project ID**: Required for builds
- **Bundle size**: ~50MB recommended max
- **Asset size**: Individual assets < 10MB

### Build Requirements
- **iOS**: Requires Apple Developer account
- **Android**: Free, but needs Google Play account
- **Build time**: ~10-20 minutes per platform

### Runtime
- **JavaScript bundle**: Must be < 50MB
- **Native modules**: Must be compatible with Expo SDK
- **Updates**: OTA updates limited to JS/assets, not native

---

## 📐 ARCHITECTURE RULES

### Vercel Function Structure
```
✅ CORRECT (Consolidated):
/api/auth/[action].ts        # 1 function, handles 5 endpoints
/api/calendar/[action].ts    # 1 function, handles 6 endpoints
/api/routes/[action].ts      # 1 function, handles 5 endpoints
/api/user/[action].ts        # 1 function, handles 4 endpoints
/api/parking.ts              # 1 function
/api/version.ts              # 1 function
/api/report-error.ts         # 1 function
Total: 7 functions ✅

❌ WRONG (Individual):
/api/auth/login.ts           # 1 function
/api/auth/register.ts        # 1 function
/api/auth/verify.ts          # 1 function
... (23+ functions total) ❌
```

### Dynamic Routing Pattern
```typescript
// api/auth/[action].ts
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const action = req.query.action as string;
  
  switch (action) {
    case 'login':
      return await handleLogin(req, res);
    case 'register':
      return await handleRegister(req, res);
    // ...
    default:
      return res.status(404).json({ error: 'Action not found' });
  }
}
```

### URL Mapping
- `/api/auth/login` → `api/auth/[action].ts` with `action='login'`
- `/api/routes/optimize` → `api/routes/[action].ts` with `action='optimize'`
- `/api/calendar/sync` → `api/calendar/[action].ts` with `action='sync'`

---

## 📱 EXPO CONFIGURATION RULES

### Required app.json Fields
```json
{
  "expo": {
    "name": "App Name",           // Required
    "slug": "app-slug",          // Required
    "version": "1.0.0",          // Required
    "extra": {
      "eas": {
        "projectId": "uuid"       // Required for builds
      }
    },
    "runtimeVersion": {           // Required for OTA
      "policy": "appVersion"
    }
  }
}
```

### EAS Project Setup
```bash
# 1. Install EAS CLI
npm install -g eas-cli

# 2. Login
eas login

# 3. Initialize project
cd mobile
eas init

# 4. This updates app.json with projectId
```

### Environment Variables
```typescript
// Use expo-constants
import Constants from 'expo-constants';

const API_URL = Constants.expoConfig?.extra?.apiUrl || 'http://localhost:3000';
```

---

## 🚨 ENFORCEMENT RULES

### Before Writing ANY API Code
1. ✅ Count planned functions
2. ✅ Verify under 12 limit (Hobby plan)
3. ✅ Design consolidation strategy
4. ✅ Use dynamic routing pattern

### Before Writing ANY Mobile Code
1. ✅ Configure app.json completely
2. ✅ Set up EAS project
3. ✅ Configure environment variables
4. ✅ Set up API endpoint config

### Before Deploying
1. ✅ Verify function count
2. ✅ Test all endpoints
3. ✅ Check environment variables
4. ✅ Verify cron jobs work
5. ✅ Test mobile app connection

---

## 📊 CURRENT PROJECT STATUS

### Functions
- **Planned**: 23+ individual ❌
- **Actual**: Need 7 consolidated ✅
- **Progress**: 1/7 complete (auth)

### Issues Found
1. ❌ Too many functions (23+ > 12 limit)
2. ❌ Not using dynamic routing
3. ❌ EAS project ID placeholder
4. ❌ No function count validation

### Fixes Needed
1. ✅ Consolidate functions (in progress)
2. ✅ Use [action].ts pattern
3. ✅ Complete EAS setup
4. ✅ Add validation scripts

---

## 🎯 DESIGN PRINCIPLES

1. **Constraints First**: Design for limits, not around them
2. **Consolidate Early**: Group related endpoints
3. **Validate Often**: Check function count regularly
4. **Test Locally**: Verify before deploying
5. **Document Rules**: Keep this file updated

---

## 📝 NOTES

- **Vercel Hobby**: Good for development, limited for production
- **Vercel Pro**: Recommended for production ($20/mo)
- **Expo**: Free tier sufficient for most apps
- **EAS Build**: Free tier has limits, paid for more builds

---

**Last Updated**: 2024
**Status**: Active Rules - Must Follow

