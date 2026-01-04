# Testing Add Event Functionality

## ✅ Implementation Complete

The add event feature has been implemented with:
- ✅ Add Event button ("+") in header next to theme toggle
- ✅ Add Event modal with form
- ✅ API endpoint `/api/calendar/create`
- ✅ Integration with Google Calendar
- ✅ Database storage
- ✅ Error handling

## 🧪 Testing Guide

### Option 1: Test API Endpoint Directly

#### Step 1: Start API Server
```bash
cd api
vercel dev --listen 3000
```

#### Step 2: Get Authentication Token
```bash
# Register a user (or login if already registered)
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "accessCode": "CES2025"
  }'
```

Copy the `token` from the response.

#### Step 3: Test Create Event
```bash
TOKEN="paste-your-token-here"

curl -X POST http://localhost:3000/api/calendar/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "title": "Test Event",
    "location": "Las Vegas Convention Center",
    "startTime": "2024-01-15T10:00:00Z",
    "endTime": "2024-01-15T12:00:00Z",
    "description": "Test event description"
  }'
```

**Expected Success Response (201):**
```json
{
  "success": true,
  "event": {
    "id": "uuid",
    "googleEventId": "google-id",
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

### Option 2: Test UI Component

#### Step 1: Start Web App
```bash
cd figma-export
npm install  # if needed
npm run dev
```

App will be available at `http://localhost:5173` (or port shown)

#### Step 2: Get Token and Add to Browser
1. Get a token using the API (see Option 1, Step 2)
2. Open browser DevTools (F12)
3. Go to Console tab
4. Run:
   ```javascript
   localStorage.setItem('authToken', 'your-token-here');
   ```
5. Refresh the page

#### Step 3: Test the UI
1. Navigate to Events tab
2. Look for the "+" button in the header (next to theme toggle)
3. Click the "+" button
4. Fill out the form:
   - Title: "Test Event"
   - Location: "Las Vegas Convention Center" (optional)
   - Start Time: Select a future date/time
   - End Time: Select a time after start time
   - Description: "Test description" (optional)
5. Click "Create Event"
6. Should see success and modal closes

### Option 3: Use Test Script

```bash
# Make script executable
chmod +x test-create-event.sh

# Run with your token
./test-create-event.sh "your-jwt-token-here"
```

## 🔍 What to Verify

### API Endpoint Tests
- [ ] ✅ Endpoint accepts POST requests
- [ ] ✅ Returns 401 without authentication
- [ ] ✅ Returns 400 with missing required fields
- [ ] ✅ Returns 400 if end time is before start time
- [ ] ✅ Creates event in Google Calendar
- [ ] ✅ Stores event in database
- [ ] ✅ Returns event with correct zone classification
- [ ] ✅ Geocodes location correctly

### UI Component Tests
- [ ] ✅ "+" button appears in header
- [ ] ✅ Button opens modal on click
- [ ] ✅ Form validates required fields
- [ ] ✅ Date/time pickers work correctly
- [ ] ✅ Error messages display properly
- [ ] ✅ Success closes modal
- [ ] ✅ Loading state shows during submission
- [ ] ✅ Dark mode styling works

## 🐛 Common Issues

### Issue: "Please log in to create events"
**Solution**: Add token to localStorage:
```javascript
localStorage.setItem('authToken', 'your-token');
```

### Issue: 401 Unauthorized
**Solution**: 
- Token expired - get a new token
- Token format wrong - ensure it's a valid JWT
- Missing Bearer prefix - API expects "Bearer <token>"

### Issue: 500 Internal Server Error
**Possible Causes**:
- Google Calendar service account not configured
- Calendar ID missing
- Service account doesn't have write permissions
- Database connection issue

**Check**: Look at API server logs for detailed error

### Issue: Button not visible
**Solution**: 
- Check if you're on Events, Map, or Plan tab
- Button only appears in header on those screens
- Check browser console for errors

## 📝 Test Checklist

- [ ] API endpoint responds correctly
- [ ] Authentication works
- [ ] Validation works (missing fields, invalid dates)
- [ ] Event created in Google Calendar
- [ ] Event stored in database
- [ ] Zone classification works
- [ ] Geocoding works
- [ ] UI button visible
- [ ] Modal opens/closes correctly
- [ ] Form submission works
- [ ] Error handling works
- [ ] Success feedback works

## 🚀 Next Steps After Testing

1. If all tests pass, the feature is ready to use
2. If issues found, check:
   - API server logs
   - Browser console errors
   - Network tab in DevTools
   - Database connection
   - Google Calendar permissions


