#!/bin/bash

# Neon Database Setup Script
# This script helps set up the Neon database and run migrations

set -e

echo "🔧 Setting up Neon Database..."

# Check if connection string is set
if [ -z "$NEON_DATABASE_URL" ]; then
    echo "❌ NEON_DATABASE_URL environment variable is not set"
    echo "Please set it in api/.env file or export it:"
    echo "  export NEON_DATABASE_URL='your-connection-string'"
    exit 1
fi

echo "✅ Connection string found"

# Check for psql
if command -v psql &> /dev/null; then
    echo "✅ PostgreSQL client (psql) found"
    USE_PSQL=true
else
    echo "⚠️  PostgreSQL client (psql) not found"
    echo "   Install with: brew install postgresql (macOS)"
    echo "   Or use the Neon dashboard SQL editor"
    USE_PSQL=false
fi

if [ "$USE_PSQL" = true ]; then
    echo ""
    echo "📦 Running migrations..."
    
    # Run initial schema
    echo "  → Applying initial schema..."
    psql "$NEON_DATABASE_URL" -f database/migrations/001_initial_schema.sql
    
    # Run seed data
    echo "  → Seeding access codes..."
    psql "$NEON_DATABASE_URL" -f database/migrations/002_seed_access_codes.sql
    
    echo ""
    echo "✅ Migrations complete!"
    
    # Verify setup
    echo ""
    echo "🔍 Verifying setup..."
    psql "$NEON_DATABASE_URL" -c "SELECT COUNT(*) as access_codes_count FROM access_codes;"
    psql "$NEON_DATABASE_URL" -c "\dt" | head -20
    
    echo ""
    echo "✅ Database setup complete!"
else
    echo ""
    echo "📝 To run migrations manually:"
    echo "   1. Go to Neon dashboard: https://console.neon.tech"
    echo "   2. Open SQL Editor"
    echo "   3. Copy contents of: database/migrations/001_initial_schema.sql"
    echo "   4. Paste and run"
    echo "   5. Repeat for: database/migrations/002_seed_access_codes.sql"
fi


