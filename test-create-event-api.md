# Testing Create Event API

## Quick Test

### 1. Get a JWT Token

First, register or login to get a token:

```bash
# Register a new user
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "accessCode": "CES2025"
  }'
```

Response will include a `token` field. Copy that token.

### 2. Test Create Event Endpoint

```bash
# Use the token from step 1
TOKEN="your-jwt-token-here"

curl -X POST http://localhost:3000/api/calendar/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "title": "Test Event",
    "location": "Las Vegas Convention Center",
    "startTime": "2024-01-15T10:00:00Z",
    "endTime": "2024-01-15T12:00:00Z",
    "description": "This is a test event"
  }'
```

### 3. Expected Response

**Success (201 Created):**
```json
{
  "success": true,
  "event": {
    "id": "uuid-here",
    "googleEventId": "google-calendar-id",
    "title": "Test Event",
    "location": "Las Vegas Convention Center",
    "startTime": "2024-01-15T10:00:00.000Z",
    "endTime": "2024-01-15T12:00:00.000Z",
    "zone": "convention",
    "lat": 36.1147,
    "lng": -115.1728
  },
  "googleCalendarUrl": "https://calendar.google.com/..."
}
```

**Error (400/401/500):**
```json
{
  "error": "Error message here"
}
```

## Using the Test Script

```bash
# Make script executable (already done)
chmod +x test-create-event.sh

# Run with your token
./test-create-event.sh "your-jwt-token-here"
```

## Testing the UI

### Start the Web App

```bash
cd figma-export
npm install  # if not already done
npm run dev
```

The app will be available at `http://localhost:5173` (or the port Vite assigns).

### Test Flow

1. **Note**: The web app currently uses mock authentication, so it won't have a real token in localStorage
2. To test the UI properly, you would need to:
   - Integrate real authentication (call the API login endpoint)
   - Store the token in localStorage
   - Then the Add Event button will work

### Manual Token Test

You can manually add a token to test the UI:

1. Open browser DevTools (F12)
2. Go to Console tab
3. Run:
   ```javascript
   localStorage.setItem('authToken', 'your-jwt-token-here');
   ```
4. Refresh the page
5. Click the "+" button in the header
6. Fill out the form and submit

## Common Issues

### 401 Unauthorized
- Token is missing or invalid
- Token has expired
- Solution: Get a new token by logging in again

### 500 Internal Server Error
- Google Calendar service account not configured
- Calendar ID missing
- Service account doesn't have write permissions
- Check API logs for details

### 400 Bad Request
- Missing required fields (title, startTime, endTime)
- Invalid date format
- End time before start time


