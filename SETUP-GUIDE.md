# DealNest Setup Guide

## 🚀 Complete Setup Instructions

Follow these steps to get the DealNest notification service running locally.

### Step 1: Start Redis

```bash
# Start Redis using Docker Compose
docker-compose up redis -d

# Verify Redis is running
docker-compose ps
```

### Step 2: Setup Supabase

1. **Create Supabase Project**
   - Go to [supabase.com](https://supabase.com)
   - Click "New Project"
   - Choose organization and enter project details
   - Wait for project to be created

2. **Get API Credentials**
   - Go to Settings → API
   - Copy the "Project URL" and "service_role" key
   - **Important**: Use the service_role key, not the anon key

3. **Run Database Schema**
   - Go to SQL Editor in Supabase dashboard
   - Copy and paste the contents of `sql/schema.sql`
   - Click "Run" to execute the schema
   - **Note the user UUIDs** displayed in the results

### Step 3: Configure Backend Environment

```bash
cd backend
cp .env.example .env
```

Edit `.env` with your Supabase credentials:
```env
PORT=3001
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
REDIS_URL=redis://localhost:6379
NODE_ENV=development
```

### Step 4: Install Backend Dependencies

```bash
# In backend directory
npm install
```

### Step 5: Start Backend Server

```bash
# In backend directory (Terminal 1)
npm run dev

# You should see:
# 🚀 DealNest Notification Service Started
# 📡 Server running on port 3001
```

### Step 6: Start Worker Process

```bash
# In backend directory (Terminal 2)
npm run worker

# You should see:
# 🔧 DealNest Notification Worker Started
# 👷 Worker is ready and waiting for jobs...
```

### Step 7: Setup Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
```

Edit `.env.local` if needed:
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

### Step 8: Start Frontend

```bash
# In frontend directory (Terminal 3)
npm run dev

# You should see:
# ready - started server on 0.0.0.0:3000
```

## 🧪 Testing the System

### Option 1: Using the Frontend

1. Open http://localhost:3000
2. Copy user UUIDs from your Supabase SQL results
3. Fill in the "Send Message" form
4. Click "Send Message"
5. Copy the returned message ID
6. Either:
   - Wait 1-3 minutes to see email in worker console, OR
   - Use "Mark as Read" form to cancel notification

### Option 2: Using cURL Commands

**Production User UUIDs:**
- **Alice Johnson** (`alice@example.com`): `fd937cf4-9c1c-4f36-9eba-72d679cc8b09`
- **Bob Smith** (`bob@example.com`): `c7f690df-d600-4da9-baba-57127b40cd36`
- **Charlie Brown** (`charlie@example.com`): `bebc703a-f0e5-4bf4-960f-ff10fb133b11`

```bash
# Create a message (Alice to Bob)
curl -X POST http://localhost:3001/api/messages \
  -H "Content-Type: application/json" \
  -d '{
    "sender_id": "fd937cf4-9c1c-4f36-9eba-72d679cc8b09",
    "recipient_id": "c7f690df-d600-4da9-baba-57127b40cd36",
    "body": "Test notification message from Alice to Bob"
  }'

# Copy the message ID from the response, then mark as read
curl -X POST http://localhost:3001/api/messages/mark-read \
  -H "Content-Type: application/json" \
  -d '{
    "message_id": "REPLACE-WITH-ACTUAL-MESSAGE-ID"
  }'

# Check unread count for Bob
curl http://localhost:3001/api/messages/unread/c7f690df-d600-4da9-baba-57127b40cd36
```

### Expected Console Output

**Server Console:**
```
✅ Message created: abc123... from Alice Johnson to Bob Smith
⏰ Notification scheduled for 2 minute(s) (Job ID: job-456...)
```

**Worker Console (if message not read):**
```
🔄 Processing notification job job-456... for message abc123...
📨 EMAIL NOTIFICATION SENT (Console Mode):
=====================================
To: bob@example.com
Subject: You have 1 unread message - DealNest
Body:
Hello Bob Smith!
You have 1 unread message waiting for you on DealNest...
=====================================
```

**Worker Console (if message marked as read):**
```
🔄 Processing notification job job-456... for message abc123...
📖 Message abc123... already read, skipping notification
```

## 🧪 Running Tests

```bash
cd backend
npm test

# Expected output:
# PASS tests/messages.test.js
# PASS tests/worker.test.js
# Test Suites: 2 passed, 2 total
# Tests: X passed, X total
```

## 🔍 Troubleshooting

### Backend won't start
- Check Redis is running: `docker-compose ps`
- Verify Supabase credentials in `.env`
- Check port 3001 is not in use: `lsof -i :3001`

### Worker shows database errors
- Verify SUPABASE_SERVICE_KEY is the service_role key
- Check network connectivity to Supabase
- Ensure schema was run successfully

### Frontend can't connect to API
- Verify backend is running on port 3001
- Check NEXT_PUBLIC_API_URL in `.env.local`
- Check browser console for CORS errors

### No email notifications
- Check worker console for job processing logs
- Verify notification delay hasn't expired
- Check Redis connection in worker logs

### Tests failing
- Ensure test environment variables are set
- Check mocks are properly configured
- Run tests with `npm test -- --verbose` for details

## 📋 Verification Checklist

- [ ] Redis container is running
- [ ] Supabase project created and schema executed
- [ ] Backend server starts without errors
- [ ] Worker process connects to Redis and Supabase
- [ ] Frontend loads at http://localhost:3000
- [ ] Can create messages via frontend or cURL
- [ ] Notifications appear in worker console after delay
- [ ] Can mark messages as read to cancel notifications
- [ ] Tests pass with `npm test`

## 🎯 Demo Script

For a complete demonstration:

1. **Setup** (5 minutes)
   - Start all services as described above
   - Verify all consoles show "ready" status

2. **Demo Flow 1: Successful Notification** (3 minutes)
   - Send message via frontend
   - Show scheduled job in server console
   - Wait for delay (or reduce delay in database)
   - Show email notification in worker console

3. **Demo Flow 2: Cancelled Notification** (2 minutes)
   - Send another message
   - Immediately mark as read
   - Show job cancellation in logs
   - Wait past delay to confirm no email sent

4. **Code Walkthrough** (10 minutes)
   - Show job scheduling in `routes/messages.js`
   - Show job cancellation logic
   - Show worker idempotency in `worker.js`
   - Explain database schema and indexes

This completes the full setup and demonstration of the DealNest notification service!
