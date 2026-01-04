#!/bin/bash
# Validate Vercel function count before deployment
# This script should be run before every deployment

set -e

echo "🔍 Validating Vercel function count..."

# Count actual serverless functions (files in /api that export handlers)
FUNCTION_COUNT=$(find api -name "*.ts" -type f \
  ! -path "*/node_modules/*" \
  ! -path "*/__tests__/*" \
  ! -path "*/utils/*" \
  ! -path "*/types/*" \
  ! -path "*/config/*" \
  ! -name "*.test.ts" \
  ! -name "*.spec.ts" \
  | grep -E "(auth|calendar|routes|user|parking|version|report-error)" \
  | wc -l | tr -d ' ')

# Count dynamic route files (these count as 1 each, but handle multiple endpoints)
DYNAMIC_ROUTES=$(find api -name "\[*\]\.ts" -type f | wc -l | tr -d ' ')

echo "📊 Function Count: $FUNCTION_COUNT"
echo "📊 Dynamic Routes: $DYNAMIC_ROUTES"

# Vercel Hobby plan limit
MAX_FUNCTIONS=12

if [ "$FUNCTION_COUNT" -gt "$MAX_FUNCTIONS" ]; then
  echo "❌ ERROR: Function count ($FUNCTION_COUNT) exceeds Vercel Hobby limit ($MAX_FUNCTIONS)"
  echo ""
  echo "Functions found:"
  find api -name "*.ts" -type f \
    ! -path "*/node_modules/*" \
    ! -path "*/__tests__/*" \
    ! -path "*/utils/*" \
    ! -path "*/types/*" \
    ! -path "*/config/*" \
    ! -name "*.test.ts" \
    ! -name "*.spec.ts" \
    | grep -E "(auth|calendar|routes|user|parking|version|report-error)" \
    | sed 's|^|  - |'
  echo ""
  echo "💡 Solution: Consolidate functions using [action].ts pattern"
  echo "   See: ARCHITECTURE_RULES.md"
  exit 1
else
  echo "✅ Function count ($FUNCTION_COUNT) is within limit ($MAX_FUNCTIONS)"
fi

# Check for individual function files that should be consolidated
echo ""
echo "🔍 Checking for functions that should be consolidated..."

INDIVIDUAL_AUTH=$(find api/auth -name "*.ts" -type f ! -name "\[*\]\.ts" ! -name "auth-service.ts" 2>/dev/null | wc -l | tr -d ' ')
INDIVIDUAL_ROUTES=$(find api/routes -name "*.ts" -type f ! -name "\[*\]\.ts" 2>/dev/null | wc -l | tr -d ' ')
INDIVIDUAL_USER=$(find api/user -name "*.ts" -type f ! -name "\[*\]\.ts" 2>/dev/null | wc -l | tr -d ' ')
INDIVIDUAL_CALENDAR=$(find api/calendar -name "*.ts" -type f ! -name "\[*\]\.ts" 2>/dev/null | wc -l | tr -d ' ')

if [ "$INDIVIDUAL_AUTH" -gt 0 ] || [ "$INDIVIDUAL_ROUTES" -gt 0 ] || [ "$INDIVIDUAL_USER" -gt 0 ] || [ "$INDIVIDUAL_CALENDAR" -gt 0 ]; then
  echo "⚠️  WARNING: Found individual function files that should be consolidated:"
  [ "$INDIVIDUAL_AUTH" -gt 0 ] && echo "  - Auth: $INDIVIDUAL_AUTH files (should use auth/[action].ts)"
  [ "$INDIVIDUAL_ROUTES" -gt 0 ] && echo "  - Routes: $INDIVIDUAL_ROUTES files (should use routes/[action].ts)"
  [ "$INDIVIDUAL_USER" -gt 0 ] && echo "  - User: $INDIVIDUAL_USER files (should use user/[action].ts)"
  [ "$INDIVIDUAL_CALENDAR" -gt 0 ] && echo "  - Calendar: $INDIVIDUAL_CALENDAR files (should use calendar/[action].ts)"
  echo ""
  echo "💡 Recommendation: Consolidate these into [action].ts files"
else
  echo "✅ All functions properly consolidated"
fi

echo ""
echo "✅ Validation complete!"

