# Platform Rules Summary - What We Learned

## 🎯 The Problem

We built the app **first**, then discovered platform constraints **after**, causing:
- ❌ 25 functions when limit is 12
- ❌ Need to refactor/consolidate
- ❌ Deployment blocked
- ❌ Time wasted on rework

## ✅ The Solution

**Design for constraints FIRST, then build.**

---

## 📋 VERCEL RULES (Must Know Before Building)

### Hard Limits
- **Hobby Plan**: 12 serverless functions max
- **Pro Plan**: Unlimited functions ($20/mo)
- **Execution Time**: 10s (Hobby), 60s (Pro)
- **Build Time**: 45 minutes max

### Function Structure
- **One file = One function** (in `/api` directory)
- **Use dynamic routing**: `[action].ts` pattern
- **Consolidate related endpoints** into single functions

### Architecture Pattern
```
✅ CORRECT:
/api/auth/[action].ts     # 1 function, 5 endpoints
/api/calendar/[action].ts # 1 function, 6 endpoints
/api/routes/[action].ts   # 1 function, 5 endpoints
/api/user/[action].ts     # 1 function, 4 endpoints
/api/parking.ts           # 1 function
/api/version.ts           # 1 function
/api/report-error.ts      # 1 function
Total: 7 functions ✅

❌ WRONG:
/api/auth/login.ts        # 1 function
/api/auth/register.ts     # 1 function
... (25+ functions) ❌
```

---

## 📱 EXPO RULES (Must Know Before Building)

### Required Configuration
- **app.json**: Must be complete and valid
- **EAS Project ID**: Required for builds (`eas init`)
- **Runtime Version**: Required for OTA updates
- **Plugins**: Configure permissions here

### Setup Steps
1. Run `eas init` to get project ID
2. Update `app.json` with project ID
3. Configure environment variables
4. Set up API endpoint URLs

---

## 🛠️ VALIDATION TOOLS

### Function Count Validator
```bash
npm run validate:functions
```

This checks:
- ✅ Function count < 12
- ✅ Uses dynamic routing pattern
- ✅ No individual files that should be consolidated

### Pre-Deploy Hook
```bash
npm run predeploy
```

Runs:
- Function count validation
- TypeScript type checking

---

## 📚 DOCUMENTATION CREATED

1. **ARCHITECTURE_RULES.md**: Complete architecture guide
2. **PLATFORM_CONSTRAINTS.md**: Hard limits and rules
3. **scripts/validate-function-count.sh**: Validation script

---

## 🎯 CURRENT STATUS

### Functions
- **Current**: 25 functions ❌
- **Target**: 7 functions ✅
- **Progress**: 1/7 complete (auth/[action].ts)

### Next Steps
1. Complete function consolidation
2. Delete old individual files
3. Run validation
4. Deploy

---

## 💡 KEY LESSONS

1. **Research constraints FIRST**
2. **Design architecture for limits**
3. **Validate before building**
4. **Use dynamic routing from start**
5. **Document rules and patterns**

---

## 🚀 GOING FORWARD

### Before Starting Any Project
1. ✅ Read platform documentation
2. ✅ Understand limits and constraints
3. ✅ Design architecture for constraints
4. ✅ Create validation scripts
5. ✅ Document rules
6. ✅ Then start building

### Development Workflow
1. Design → 2. Validate → 3. Build → 4. Test → 5. Deploy

**Not**: Build → Discover Issues → Refactor → Deploy

---

**Remember**: Constraints are features, not bugs. Design for them from day one.

