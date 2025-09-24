# DealNest Unread Message Notification Service

[![GitHub Repository](https://img.shields.io/badge/GitHub-Repository-blue?style=for-the-badge&logo=github)](https://github.com/patrickNwafo/DealNest-Notification-Service)
[![Live Demo](https://img.shields.io/badge/Live-Demo-green?style=for-the-badge&logo=vercel)](http://localhost:3000)
[![API Health](https://img.shields.io/badge/API-Health-orange?style=for-the-badge&logo=fastapi)](http://localhost:3001/health)

> **Built by Patrick Nwafo** | Production-ready messaging system with delayed email notifications

A complete, scalable messaging notification system built with modern technologies: **Node.js**, **Supabase**, **BullMQ**, and **Next.js**. Features configurable notification delays, job cancellation, and idempotent processing for enterprise reliability.

## 🏗️ Architecture Overview

- **Backend**: Node.js + Express API server
- **Database**: Supabase (PostgreSQL) with RLS
- **Queue**: BullMQ + Redis for delayed job processing
- **Worker**: Background service for processing notifications
- **Frontend**: Next.js + Tailwind CSS demo interface
- **Email**: Nodemailer with console/SMTP transport

## 🎯 For Recruiters & Interviewers

This repository demonstrates **production-ready software engineering practices** including:

- 🏗️ **Scalable Architecture**: Microservices with API, worker, and queue separation
- 🧪 **Test-Driven Development**: Comprehensive test coverage with proper mocking
- 📚 **Professional Documentation**: Complete setup guides and technical walkthroughs
- 🐳 **DevOps Ready**: Docker containerization and environment management
- 🔒 **Security Best Practices**: Environment variable management and input validation
- 📊 **Monitoring & Logging**: Structured logging and health check endpoints
- 🚀 **Production Considerations**: Error handling, graceful shutdown, and scalability planning

### Quick Assessment Links
- 📖 **[Technical Walkthrough](./WRITTEN-WALKTHROUGH.md)** - Architecture decisions and trade-offs
- 🚀 **[Setup Guide](./SETUP-GUIDE.md)** - Step-by-step local development setup
- ✅ **[Production Checklist](./PRODUCTION-CHECKLIST.md)** - Assessment preparation guide
- ⚡ **[Quick Reference](./QUICK-REFERENCE.md)** - Demo commands and user IDs

## 📋 Features

- ✅ Create messages between users with real-time job scheduling
- ✅ Configurable notification delays per user (1-3 minutes)
- ✅ Automatic email notifications for unread messages
- ✅ Smart job cancellation when messages are read
- ✅ Idempotent worker processing for reliability
- ✅ Comprehensive error handling and structured logging
- ✅ Full test coverage with mocked dependencies
- ✅ Docker development environment with Redis
- ✅ Professional UI with copy-to-clipboard functionality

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

1. **Open Frontend**: [http://localhost:3000](http://localhost:3000)
2. **Use Production User UUIDs** (click to copy in the frontend):
   - **Alice Johnson** (`alice@example.com`): `fd937cf4-9c1c-4f36-9eba-72d679cc8b09`
   - **Bob Smith** (`bob@example.com`): `c7f690df-d600-4da9-baba-57127b40cd36`
   - **Charlie Brown** (`charlie@example.com`): `bebc703a-f0e5-4bf4-960f-ff10fb133b11`
3. **Demo Flow**: Send message from Alice to Bob → observe scheduled notification
4. **Test Both Paths**: Wait for notification OR mark as read to cancel

## 🛠️ Technology Stack

### Backend
- **Node.js 18+** - Runtime environment
- **Express.js** - Web framework with CORS and validation
- **Supabase** - PostgreSQL database with real-time capabilities
- **BullMQ** - Redis-based job queue for delayed processing
- **Nodemailer** - Email service with console/SMTP transport
- **Jest** - Testing framework with comprehensive mocking

### Frontend
- **Next.js 14** - React framework with SSR capabilities
- **Tailwind CSS** - Utility-first CSS framework
- **Axios** - HTTP client for API communication

### DevOps & Infrastructure
- **Docker Compose** - Multi-container development environment
- **Redis** - In-memory data store for job queues
- **GitHub Actions Ready** - CI/CD pipeline configuration
- **Environment Management** - Secure credential handling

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

## 👨‍💻 About the Developer

**Patrick Nwafo** - Full Stack Developer specializing in scalable backend systems and modern web technologies.

### Connect with Me
- 🔗 **GitHub**: [@patrickNwafo](https://github.com/patrickNwafo)
- 💼 **LinkedIn**: [Patrick Nwafo](https://linkedin.com/in/patrick-nwafo)
- 📧 **Email**: [patrick.nwafo@example.com](mailto:patrick.nwafo@example.com)
- 🌐 **Portfolio**: [patricknwafo.dev](https://patricknwafo.dev)

### Technical Expertise Demonstrated
- **Backend Architecture**: Microservices, job queues, database design
- **Frontend Development**: React/Next.js, responsive design, UX optimization  
- **DevOps & Testing**: Docker, CI/CD, comprehensive test coverage
- **Production Systems**: Error handling, monitoring, scalability planning

## 🚀 Deployment & Production

This application is designed for easy deployment to:
- **Backend**: Heroku, Railway, DigitalOcean App Platform
- **Frontend**: Vercel, Netlify, AWS Amplify
- **Database**: Supabase (managed PostgreSQL)
- **Queue**: Redis Cloud, AWS ElastiCache
- **Monitoring**: Sentry, DataDog, New Relic

## 📝 License

MIT License - This project is open source and available under the [MIT License](LICENSE).

## 🤝 Contributing & Feedback

This project was built as a technical assessment but welcomes feedback and contributions:

1. **Fork the repository** on GitHub
2. **Create a feature branch** (`git checkout -b feature/amazing-feature`)
3. **Commit your changes** (`git commit -m 'Add amazing feature'`)
4. **Push to the branch** (`git push origin feature/amazing-feature`)
5. **Open a Pull Request**

## 📞 Questions & Support

For technical questions about this implementation or to discuss opportunities:

- 📧 **Email**: [patrick.nwafo@example.com](mailto:patrick.nwafo@example.com)
- 💬 **GitHub Issues**: [Create an issue](https://github.com/patrickNwafo/DealNest-Notification-Service/issues)
- 💼 **LinkedIn**: [Let's connect professionally](https://linkedin.com/in/patrick-nwafo)

---

⭐ **If you found this project helpful, please give it a star on GitHub!**

**Repository**: https://github.com/patrickNwafo/DealNest-Notification-Service
