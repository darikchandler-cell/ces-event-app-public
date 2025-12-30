# Error Checking Guide

## Overview

This project includes automated error checking for Git and Vercel operations to prevent deployment issues and catch problems early.

## Quick Check

Run the error checking script:
```bash
./scripts/check-errors.sh all
```

Or check individually:
```bash
./scripts/check-errors.sh git    # Check Git status
./scripts/check-errors.sh vercel # Check Vercel status
```

## Cursor AI Rules

The `.cursorrules` file contains rules that instruct Cursor AI to:
- Always check for Git errors before/after operations
- Always check for Vercel errors before/after deployments
- Verify exit codes and error messages
- Never assume operations succeeded without verification

## What Gets Checked

### Git Checks
- ✅ Working directory status
- ✅ Uncommitted changes
- ✅ Branch status
- ✅ Remote sync status
- ✅ Sensitive files in git

### Vercel Checks
- ✅ Authentication status
- ✅ Project linking
- ✅ Environment variables
- ✅ Deployment status
- ✅ Build errors

## Integration

The `.cursorrules` file is automatically read by Cursor AI, so these checks will be performed automatically during development.

## Manual Checks

Before any important operation, run:
```bash
./scripts/check-errors.sh all
```

This will give you a complete status report before proceeding.


