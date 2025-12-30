# Database Setup with Neon CLI

## Prerequisites

1. Install Neon CLI (already installed)
2. Create a Neon account at https://neon.tech
3. Create a new project in Neon dashboard

## Setup Steps

### 1. Initialize Neon Project

```bash
# Login to Neon (if not already)
neon auth

# Create a new project (or link to existing)
neon projects create ces-event-navigator

# Get connection string
neon connection-string
```

### 2. Run Migrations

```bash
# Apply all migrations
neon migrations apply

# Or apply specific migration
neon migrations apply --file database/migrations/001_initial_schema.sql
```

### 3. Set Environment Variables

Add the connection string to your environment:

```bash
# For local development (.env)
NEON_DATABASE_URL=postgresql://user:password@host/database?sslmode=requireser:password@host/database?sslmode=requireser:password@host/database?sslmode=require

# For Vercel
vercel env add NEON_DATABASE_URL
```

### 4. Seed Initial Data (Optional)

```bash
neon migrations apply --file database/migrations/002_seed_access_codes.sql
```

## Migration Files

- `001_initial_schema.sql` - Creates all tables and indexes
- `002_seed_access_codes.sql` - Seeds initial access codes

## Access Codes Management

Access codes can be managed in two ways:

1. **Config file** (recommended for MVP): `config/access-codes.json`
2. **Database**: Insert into `access_codes` table

To add a new code via config file:
```json
{
  "activeCodes": ["CES2025", "NEWCODE123"],
  "revokedCodes": []
}
```

To add via database:
```sql
INSERT INTO access_codes (code) VALUES ('NEWCODE123');
```

## Useful Neon CLI Commands

```bash
# List projects
neon projects list

# Get connection string
neon connection-string

# Run SQL query
neon query "SELECT * FROM users LIMIT 10"

# Create branch (for testing)
neon branches create test-branch

# View database dashboard
neon dashboard
```


