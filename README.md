# DealNest Unread Message Notification Service

A complete messaging system with delayed email notifications built with Node.js, Supabase, BullMQ, and Next.js.

## 🏗️ Architecture Overview

- **Backend**: Node.js + Express API server
- **Database**: Supabase (PostgreSQL) with RLS
- **Queue**: BullMQ + Redis for delayed job processing
- **Worker**: Background service for processing notifications
- **Frontend**: Next.js + Tailwind CSS demo interface
- **Email**: Nodemailer with console/SMTP transport

## 📋 Features

- ✅ Create messages between users
- ✅ Configurable notification delays per user
- ✅ Automatic email notifications for unread messages
- ✅ Cancel notifications when messages are read
- ✅ Idempotent worker processing
- ✅ Comprehensive error handling and logging
- ✅ Full test coverage
- ✅ Docker development environment

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- Docker and Docker Compose
- Supabase account (free tier works)

### 1. Clone and Setup

```bash
git clone <your-repo-url>
cd DealNest
```

### 2. Start Redis

```bash
docker-compose up redis -d
```

### 3. Setup Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to Settings → API to get your URL and service role key
3. In the SQL Editor, run the schema from `sql/schema.sql`
4. Note the user UUIDs created by the schema

### 4. Configure Environment

```bash
cd backend
cp .env.example .env
```

Edit `.env` with your Supabase credentials:
```env
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_KEY=your-service-role-key-here
REDIS_URL=redis://localhost:6379
PORT=3001
```

### 5. Install and Start Backend

```bash
# In backend directory
npm install
npm run dev
```

### 6. Start Worker (New Terminal)

```bash
# In backend directory
npm run worker
```

### 7. Start Frontend (New Terminal)

```bash
cd frontend
npm install
npm run dev
```

### 8. Test the System

1. Open http://localhost:3000
2. Use these production user UUIDs (click to copy in the frontend):
   - **Alice Johnson** (`alice@example.com`): `fd937cf4-9c1c-4f36-9eba-72d679cc8b09`
   - **Bob Smith** (`bob@example.com`): `c7f690df-d600-4da9-baba-57127b40cd36`
   - **Charlie Brown** (`charlie@example.com`): `bebc703a-f0e5-4bf4-960f-ff10fb133b11`
3. Send a message and observe the scheduled notification
4. Either wait for the delay or mark the message as read to test cancellation

## 📁 Project Structure

```
DealNest/
├── backend/                 # Node.js API server and worker
│   ├── lib/                # Shared libraries
│   │   ├── supabase.js     # Supabase client configuration
│   │   ├── queue.js        # BullMQ queue setup
│   │   └── email.js        # Email service with nodemailer
│   ├── routes/             # Express route handlers
│   │   └── messages.js     # Message API endpoints
│   ├── tests/              # Jest test suites
│   │   ├── setup.js        # Test configuration
│   │   ├── messages.test.js # API endpoint tests
│   │   └── worker.test.js  # Worker logic tests
│   ├── server.js           # Main Express server
│   ├── worker.js           # BullMQ worker process
│   ├── package.json        # Backend dependencies
│   └── .env.example        # Environment template
├── frontend/               # Next.js demo interface
│   ├── pages/              # Next.js pages
│   │   ├── _app.js         # App configuration
│   │   └── index.js        # Main demo interface
│   ├── styles/             # Tailwind CSS styles
│   │   └── globals.css     # Global styles and components
│   ├── package.json        # Frontend dependencies
│   └── next.config.js      # Next.js configuration
├── sql/                    # Database schema
│   └── schema.sql          # Supabase table definitions
├── docker-compose.yml      # Development environment
└── README.md              # This file
```

## 🔧 API Endpoints

### POST /api/messages
Create a new message and schedule notification.

**Request:**
```json
{
  "sender_id": "uuid",
  "recipient_id": "uuid", 
  "body": "Message content"
}
```

**Response:**
```json
{
  "message": {
    "id": "message-uuid",
    "sender_id": "uuid",
    "recipient_id": "uuid",
    "body": "Message content",
    "is_read": false,
    "created_at": "2023-12-01T10:00:00Z",
    "notification_job_id": "job-123"
  },
  "scheduled_notification": {
    "job_id": "job-123",
    "delay_minutes": 2,
    "will_send_at": "2023-12-01T10:02:00Z"
  }
}
```

### POST /api/messages/mark-read
Mark a message as read and cancel pending notification.

**Request:**
```json
{
  "message_id": "message-uuid"
}
```

**Response:**
```json
{
  "message": "Message marked as read successfully",
  "data": {
    "id": "message-uuid",
    "is_read": true,
    "notification_job_id": null
  },
  "notification_cancelled": true
}
```

### GET /api/messages/unread/:userId
Get unread message count for a user.

**Response:**
```json
{
  "user_id": "user-uuid",
  "unread_count": 3
}
```

## 🧪 Testing

### Run Backend Tests
```bash
cd backend
npm test
```

### Manual Testing with cURL

**Create a message:**
```bash
curl -X POST http://localhost:3001/api/messages \
  -H "Content-Type: application/json" \
  -d '{
    "sender_id": "fd937cf4-9c1c-4f36-9eba-72d679cc8b09",
    "recipient_id": "c7f690df-d600-4da9-baba-57127b40cd36", 
    "body": "Test message from Alice to Bob"
  }'
```

**Mark message as read:**
```bash
curl -X POST http://localhost:3001/api/messages/mark-read \
  -H "Content-Type: application/json" \
  -d '{
    "message_id": "REPLACE-WITH-MESSAGE-ID-FROM-RESPONSE"
  }'
```

## 📧 Email Configuration

### Development (Console Output)
By default, emails are printed to the worker console. No additional setup required.

### Production (SMTP)
Add SMTP configuration to your `.env`:
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
FROM_EMAIL=noreply@dealnest.com
```

## 🐳 Docker Development

### Start only Redis:
```bash
docker-compose up redis -d
```

### Start Redis with management UI:
```bash
docker-compose --profile tools up redis redis-commander -d
```
Access Redis Commander at http://localhost:8081

### Stop services:
```bash
docker-compose down
```

## 🔍 Monitoring and Debugging

### View Worker Logs
The worker provides detailed console output:
- ✅ Job processing status
- 📧 Email notifications (console mode)
- 🚫 Job cancellations
- ❌ Error handling

### View API Logs
The server logs all HTTP requests and responses.

### Redis Queue Monitoring
Use Redis Commander (see Docker section) or connect directly:
```bash
redis-cli -h localhost -p 6379
KEYS *
```

## 🏃‍♂️ Demo Flow

1. **Send a message** using the frontend or cURL
2. **Observe the scheduled job** in server logs
3. **Wait for notification delay** (1-3 minutes based on recipient settings)
4. **See email printed** in worker console
5. **Alternative: Mark message as read** before delay expires
6. **Observe job cancellation** in worker logs

## ✅ Acceptance Criteria Checklist

- ✅ Messages created with configurable notification delays
- ✅ BullMQ jobs scheduled and stored in database
- ✅ Worker processes jobs idempotently
- ✅ Email notifications sent with unread count
- ✅ Jobs cancelled when messages marked as read
- ✅ Comprehensive error handling and logging
- ✅ Full test coverage with mocked dependencies
- ✅ Docker environment for Redis
- ✅ Next.js frontend for testing
- ✅ Clear documentation and setup instructions

## 🚀 Production Considerations

### Database
- Use connection pooling for Supabase
- Add database indexes for performance
- Implement proper RLS policies
- Consider read replicas for high load

### Queue Management
- Use Redis Cluster for high availability
- Implement proper retry policies
- Add queue monitoring and alerting
- Consider job priority levels

### Email Service
- Use dedicated email service (SendGrid, AWS SES)
- Implement email templates
- Add unsubscribe functionality
- Track email delivery status

### Monitoring
- Add application metrics (Prometheus)
- Implement structured logging
- Set up error tracking (Sentry)
- Monitor queue health and job processing times

### Security
- Implement API rate limiting
- Add authentication and authorization
- Use environment-specific service keys
- Encrypt sensitive data at rest

### Scalability
- Implement horizontal scaling for workers
- Use load balancers for API servers
- Consider message batching for high volume
- Implement circuit breakers for external services

## 📝 License

MIT License - see LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass
6. Submit a pull request

## 📞 Support

For questions or issues, please create an issue in the repository or contact the development team.
