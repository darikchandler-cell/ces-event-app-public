# Platform Architecture Rules & Constraints

## 🎯 Philosophy
**Design for constraints FIRST, then build.** Understand platform limits before writing code.

---

## 📋 VERCEL CONSTRAINTS

### Serverless Functions Limits
- **Hobby Plan**: 12 serverless functions maximum
- **Pro Plan**: Unlimited functions
- **Enterprise**: Unlimited functions

### Function Structure Rules
1. **File-based routing**: Each file in `/api` directory = 1 serverless function
2. **Dynamic routes**: Use `[param].ts` for dynamic segments
3. **Function size**: Max 50MB (code + dependencies)
4. **Execution time**: 
   - Hobby: 10 seconds
   - Pro: 60 seconds (default), up to 300 seconds
   - Enterprise: 900 seconds

### Best Practices
- **Consolidate related endpoints** into single functions using dynamic routing
- **Use query parameters** to route within functions
- **Keep functions focused** but combine when hitting limits
- **Structure**: `/api/[category]/[action].ts` pattern

### Example Architecture
```
/api/
  auth/[action].ts          # Handles: verify-code, register, login, refresh, verify
  calendar/[action].ts     # Handles: events, sync, create, stats, compare-counts, diagnostic
  routes/[action].ts       # Handles: optimize, nearby, save, list, delete
  user/[action].ts         # Handles: skip-event, restore-event, star-event, unstar-event
  parking.ts               # Single endpoint
  version.ts               # Single endpoint
  report-error.ts          # Single endpoint
```

**Total: 7 functions** ✅ (Under 12 limit)

### Environment Variables
- Set in Vercel dashboard
- Available in all functions via `process.env`
- Required for production: Database, JWT secrets, API keys

### Cron Jobs
- Configured in `vercel.json`
- Path must match function route
- Example: `/api/calendar/sync` → `api/calendar/[action].ts` with action='sync'

---

## 📱 EXPO CONSTRAINTS

### App Configuration (`app.json`)
- **Required fields**: name, slug, version
- **EAS Project ID**: Must be set for builds
- **Runtime version**: Required for OTA updates
- **Plugins**: Configure native permissions here

### EAS (Expo Application Services)
- **Project ID**: Required for builds
- **Get via**: `eas init` or create in dashboard
- **Updates**: Configured via `updates.url` in app.json

### Build Requirements
- **iOS**: Requires Apple Developer account ($99/year)
- **Android**: Free (Google Play Console)
- **Web**: Can export to static files

### Environment Variables
- Use `expo-constants` for runtime access
- Use `.env` files (gitignored)
- Use `app.config.js` for dynamic config

### API Endpoints
- **Local dev**: `http://localhost:3000` or `http://127.0.0.1:3000`
- **Production**: Must be HTTPS
- **CORS**: Must be configured on backend

### Permissions
- **Location**: Required for maps/navigation
- **Notifications**: Required for event reminders
- **Configure in**: `app.json` → `plugins` section

---

## 🏗️ ARCHITECTURE DECISIONS

### API Structure (Vercel)
1. **Consolidate by domain**: Group related endpoints
2. **Use dynamic routing**: `[action].ts` pattern
3. **Route internally**: Switch statement on action
4. **Keep utilities separate**: `/utils` directory

### Mobile App Structure (Expo)
1. **Feature-based folders**: Group by feature, not type
2. **Shared utilities**: `/utils`, `/hooks`, `/contexts`
3. **Type safety**: TypeScript throughout
4. **Environment config**: Use `.env` + `app.config.js`

### Database
- **Neon PostgreSQL**: Serverless Postgres
- **Migrations**: Version controlled in `/database/migrations`
- **Connection**: Via environment variable
- **Pooling**: Handled by Neon

### Authentication
- **JWT tokens**: Access (7d) + Refresh (30d)
- **Storage**: Secure storage on mobile
- **Sessions**: Tracked in database

---

## ✅ CHECKLIST BEFORE BUILDING

### Vercel Setup
- [ ] Understand function limits (12 for Hobby)
- [ ] Plan function consolidation strategy
- [ ] Design dynamic routing structure
- [ ] Configure environment variables
- [ ] Set up cron jobs in vercel.json
- [ ] Test function routing locally

### Expo Setup
- [ ] Create EAS project (`eas init`)
- [ ] Configure app.json completely
- [ ] Set up environment variables
- [ ] Configure permissions in plugins
- [ ] Set up API endpoint configuration
- [ ] Test local development setup

### Database Setup
- [ ] Create Neon database
- [ ] Set up connection string
- [ ] Create migration files
- [ ] Test migrations locally
- [ ] Configure connection pooling

### Development Workflow
- [ ] Set up local API server (`vercel dev`)
- [ ] Set up Expo dev server
- [ ] Configure CORS for local dev
- [ ] Set up environment switching
- [ ] Test end-to-end locally

---

## 🚫 COMMON MISTAKES TO AVOID

1. **Creating too many functions** → Hit 12 limit
2. **Not using dynamic routing** → Inefficient structure
3. **Missing EAS project ID** → Can't build apps
4. **Hardcoding API URLs** → Breaks in production
5. **Not configuring CORS** → Mobile app can't connect
6. **Missing environment variables** → Functions fail
7. **Not testing locally first** → Deployment errors

---

## 📚 RESOURCES

- [Vercel Functions Documentation](https://vercel.com/docs/functions)
- [Vercel Limits](https://vercel.com/docs/limits)
- [Expo Configuration](https://docs.expo.dev/workflow/configuration/)
- [EAS Build](https://docs.expo.dev/build/introduction/)
- [Neon Documentation](https://neon.tech/docs)

---

## 🎯 CURRENT PROJECT STATUS

### Functions Count
- **Current**: 23+ individual functions ❌
- **Target**: 7 consolidated functions ✅
- **Status**: 1/7 complete (auth/[action].ts)

### Next Steps
1. Complete function consolidation
2. Delete old individual function files
3. Test all endpoints
4. Verify function count
5. Deploy to Vercel

