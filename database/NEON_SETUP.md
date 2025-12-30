# Neon Database Setup Guide

## Quick Setup

### Step 1: Create Neon Project (via Dashboard)

1. Go to https://console.neon.tech
2. Sign in or create account
3. Click "Create Project"
4. Name it: `ces-event-navigator`
5. Select your organization
6. Copy the connection string

### Step 2: Set Environment Variable

```bash
# Create .env file in api/ directory
cd api
echo "NEON_DATABASE_URL=your_connection_string_here" > .env
```

### Step 3: Run Migrations

You can run migrations using one of these methods:

#### Option A: Using psql (PostgreSQL client)
```bash
# Install psql if needed (macOS)
brew install postgresql

# Run migration
psql "$NEON_DATABASE_URL" -f database/migrations/001_initial_schema.sql
psql "$NEON_DATABASE_URL" -f database/migrations/002_seed_access_codes.sql
```

#### Option B: Using Node.js script
```bash
# Create a simple migration runner
node -e "
const { neon } = require('@neondatabase/serverless');
const fs = require('fs');
const sql = neon(process.env.NEON_DATABASE_URL);
const migration = fs.readFileSync('database/migrations/001_initial_schema.sql', 'utf8');
sql(migration).then(() => console.log('Migration complete'));
"
```

#### Option C: Using Neon Dashboard SQL Editor
1. Go to Neon dashboard
2. Open SQL Editor
3. Copy contents of `database/migrations/001_initial_schema.sql`
4. Paste and run
5. Repeat for `002_seed_access_codes.sql`

### Step 4: Verify Setup

```bash
# Test connection (using psql)
psql "$NEON_DATABASE_URL" -c "SELECT COUNT(*) FROM access_codes;"

# Or using Node.js
node -e "
const { neon } = require('@neondatabase/serverless');
const sql = neon(process.env.NEON_DATABASE_URL);
sql\`SELECT COUNT(*) as count FROM access_codes\`.then(r => console.log(r));
"
```

## Connection String Format

```
postgresql://user:password@host/database?sslmode=requireser:password@host/database?sslmode=requiresername:password@hostname/database?sslmode=require
```

## Environment Variables

### Local Development (.env)
```bash
NEON_DATABASE_URL=postgresql://user:password@host/database?sslmode=requireser:password@host/database?sslmode=requiresecret-key
JWT_REFRESH_SECRET=your-refresh-secret
GOOGLE_CALENDAR_API_KEY=your-key
GOOGLE_CALENDAR_ID=your-calendar-id
GOOGLE_MAPS_API_KEY=your-key
GOOGLE_PLACES_API_KEY=your-key
```

### Vercel Deployment
```bash
# Set environment variables in Vercel
vercel env add NEON_DATABASE_URL
vercel env add JWT_SECRET
vercel env add JWT_REFRESH_SECRET
vercel env add GOOGLE_CALENDAR_API_KEY
vercel env add GOOGLE_CALENDAR_ID
vercel env add GOOGLE_MAPS_API_KEY
vercel env add GOOGLE_PLACES_API_KEY
```

## Troubleshooting

### Connection Issues
- Ensure SSL mode is set: `?sslmode=require`
- Check firewall settings in Neon dashboard
- Verify connection string is correct

### Migration Errors
- Check if UUID extension is enabled
- Ensure you have proper permissions
- Verify table names don't conflict

### Common Commands

```bash
# List all tables
psql "$NEON_DATABASE_URL" -c "\dt"

# View table structure
psql "$NEON_DATABASE_URL" -c "\d users"

# Check indexes
psql "$NEON_DATABASE_URL" -c "\di"

# View foreign keys
psql "$NEON_DATABASE_URL" -c "
SELECT
    tc.table_name, 
    kcu.column_name, 
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name 
FROM information_schema.table_constraints AS tc 
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY';
"
```


