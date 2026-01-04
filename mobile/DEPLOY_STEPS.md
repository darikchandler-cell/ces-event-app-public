# 🚀 Step-by-Step Expo Deployment

## Current Issue
You're in the wrong directory. The `mobile` folder is inside the project directory.

## Correct Steps

### Step 1: Navigate to the correct directory
```bash
cd /Users/workstationa/Library/CloudStorage/OneDrive-Personal/Cursor/ces-event-app/mobile
```

### Step 2: Login to Expo
```bash
eas login
```

**If login fails:**
- Make sure you're using the correct email/password
- Or create a new account at: https://expo.dev/signup
- You can also try: `eas login --help` for other login options

### Step 3: Configure the project
```bash
eas build:configure
```

This will:
- Create/update your Expo project
- Generate a project ID
- Update `app.json` automatically

### Step 4: Publish the update
```bash
eas update --branch production --message "Launch Figma design"
```

## Alternative: Test Locally First

If you want to test before deploying:

```bash
cd /Users/workstationa/Library/CloudStorage/OneDrive-Personal/Cursor/ces-event-app/mobile
npm start
```

Then scan the QR code with Expo Go app.

## Troubleshooting

### "Wrong directory"
Make sure you're in:
```
/Users/workstationa/Library/CloudStorage/OneDrive-Personal/Cursor/ces-event-app/mobile
```

### "Login failed"
- Double-check your credentials
- Try resetting password at: https://expo.dev/forgot-password
- Or create a new account

### "Command not found: eas"
Install EAS CLI:
```bash
npm install -g eas-cli
```

---

**Full path to mobile directory:**
`/Users/workstationa/Library/CloudStorage/OneDrive-Personal/Cursor/ces-event-app/mobile`



