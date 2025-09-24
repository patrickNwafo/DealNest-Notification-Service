# DealNest Assessment - Quick Reference Card

## 🚀 Start Commands (Run in Order)

```bash
# 1. Start Redis
docker-compose up redis -d

# 2. Start Backend API (Terminal 1)
cd backend && npm run dev

# 3. Start Worker (Terminal 2) 
cd backend && npm run worker

# 4. Start Frontend (Terminal 3)
cd frontend && npm run dev
```

## 👥 Production User IDs (Click to Copy in Frontend)

| Name | Email | UUID | Delay |
|------|-------|------|-------|
| Alice Johnson | alice@example.com | `fd937cf4-9c1c-4f36-9eba-72d679cc8b09` | 1 min |
| Bob Smith | bob@example.com | `c7f690df-d600-4da9-baba-57127b40cd36` | 2 min |
| Charlie Brown | charlie@example.com | `bebc703a-f0e5-4bf4-960f-ff10fb133b11` | 3 min |

## 🎯 Demo URLs

- **Frontend**: http://localhost:3000
- **API Health**: http://localhost:3001/health
- **Redis Commander**: http://localhost:8081 (optional)

## ⚡ Quick Test (cURL)

```bash
# Send Message (Alice → Bob)
curl -X POST http://localhost:3001/api/messages \
  -H "Content-Type: application/json" \
  -d '{
    "sender_id": "fd937cf4-9c1c-4f36-9eba-72d679cc8b09",
    "recipient_id": "c7f690df-d600-4da9-baba-57127b40cd36",
    "body": "Demo message for assessment"
  }'

# Mark as Read (replace MESSAGE_ID)
curl -X POST http://localhost:3001/api/messages/mark-read \
  -H "Content-Type: application/json" \
  -d '{"message_id": "MESSAGE_ID_FROM_RESPONSE"}'
```

## 📊 Expected Console Output

### Server Console
```
✅ Message created: abc123... from Alice Johnson to Bob Smith
⏰ Notification scheduled for 2 minute(s) (Job ID: job-456...)
```

### Worker Console (Notification Sent)
```
🔄 Processing notification job job-456... for message abc123...
📨 EMAIL NOTIFICATION SENT (Console Mode):
To: bob@example.com
Subject: You have 1 unread message - DealNest
```

### Worker Console (Cancelled)
```
🔄 Processing notification job job-456... for message abc123...
📖 Message abc123... already read, skipping notification
```

## 🔧 Troubleshooting

| Issue | Solution |
|-------|----------|
| Redis not running | `docker-compose up redis -d` |
| Backend won't start | Check `.env` file has Supabase credentials |
| Worker shows DB errors | Verify `SUPABASE_SERVICE_KEY` is service role key |
| Frontend can't connect | Ensure backend is on port 3001 |
| No notifications | Check worker console for job processing logs |

## 🎤 Key Interview Points

### Architecture
- **API Server**: Handles HTTP requests, schedules jobs
- **Worker**: Processes delayed jobs idempotently  
- **Queue**: BullMQ + Redis for reliable job management
- **Database**: Supabase PostgreSQL with job ID tracking

### Production Features
- ✅ Idempotent worker processing
- ✅ Job cancellation via stored job IDs
- ✅ Comprehensive error handling
- ✅ Health checks and graceful shutdown
- ✅ Full test coverage with mocks

### Scalability Considerations
- Horizontal worker scaling
- Database read replicas
- Batch notification processing
- Outbox pattern for reliability

## 📁 Key Files to Show

| File | Purpose |
|------|---------|
| `backend/routes/messages.js` | API endpoints with job scheduling |
| `backend/worker.js` | Idempotent job processing |
| `backend/lib/queue.js` | BullMQ job management |
| `sql/schema.sql` | Database design with indexes |
| `frontend/pages/index.js` | Demo UI with copy functionality |

## ✅ Pre-Demo Checklist

- [ ] All services running without errors
- [ ] Frontend loads at http://localhost:3000
- [ ] User UUIDs are clickable and copy to clipboard
- [ ] Can send message and get job ID
- [ ] Can mark message as read
- [ ] Worker shows appropriate console output
- [ ] Tests pass: `cd backend && npm test`

## 🎯 30-Second Elevator Pitch

"I built a production-ready messaging notification system using Node.js, Supabase, and BullMQ. Users get email notifications for unread messages after configurable delays. The system handles job cancellation when messages are read, uses idempotent workers for reliability, and includes comprehensive testing. The frontend has one-click UUID copying for easy testing, and the architecture scales horizontally with proper error handling."

**Ready for assessment! 🚀**
