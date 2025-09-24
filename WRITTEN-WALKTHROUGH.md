# DealNest Notification Service - Technical Walkthrough

## 📋 System Overview

The DealNest Unread Message Notification Service implements a delayed notification system where users receive email alerts for unread messages after a configurable time window. The system is built with modern technologies and follows production-ready patterns.

## 🏗️ Architecture & Data Flow

### Core Components

1. **Express API Server** (`backend/server.js`)
   - Handles HTTP requests for message creation and status updates
   - Validates input and manages database transactions
   - Schedules and cancels notification jobs

2. **BullMQ Worker** (`backend/worker.js`)
   - Processes delayed notification jobs asynchronously
   - Implements idempotent job processing
   - Sends email notifications via nodemailer

3. **Supabase Database** (PostgreSQL)
   - Stores users and messages with proper relationships
   - Tracks notification job IDs for cancellation
   - Provides real-time data consistency

4. **Redis Queue** (BullMQ)
   - Manages delayed job scheduling and execution
   - Provides job persistence and retry mechanisms
   - Enables horizontal scaling of workers

### Data Models

#### Users Table
```sql
CREATE TABLE users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text NOT NULL UNIQUE,
    name text,
    notification_delay_minutes int DEFAULT 1,
    created_at timestamptz DEFAULT now()
);
```

**Purpose**: Stores user information and individual notification preferences.

#### Messages Table
```sql
CREATE TABLE messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id uuid REFERENCES users(id) ON DELETE CASCADE,
    recipient_id uuid REFERENCES users(id) ON DELETE CASCADE,
    body text NOT NULL,
    is_read boolean DEFAULT false,
    created_at timestamptz DEFAULT now(),
    notification_job_id text -- Critical for job cancellation
);
```

**Purpose**: Stores messages and tracks their read status. The `notification_job_id` field is crucial for implementing cancellation logic.

## 🔄 Scheduling & Cancellation Logic

### Message Creation Flow

1. **API Endpoint** (`POST /api/messages`)
   ```javascript
   // backend/routes/messages.js lines 45-85
   const { data: message } = await supabase
     .from('messages')
     .insert({ sender_id, recipient_id, body })
     .select()
     .single();

   const delayMs = delayMinutes * 60 * 1000;
   const jobId = await scheduleNotification(message.id, delayMs);

   await supabase
     .from('messages')
     .update({ notification_job_id: jobId })
     .eq('id', message.id);
   ```

2. **Job Scheduling** (`backend/lib/queue.js`)
   ```javascript
   // Lines 45-55
   async function scheduleNotification(messageId, delayMs) {
     const job = await notificationQueue.add(
       'send-notification',
       { messageId },
       { delay: delayMs }
     );
     return job.id; // This ID is stored in the database
   }
   ```

### Cancellation Flow

1. **Mark Read Endpoint** (`POST /api/messages/mark-read`)
   ```javascript
   // backend/routes/messages.js lines 135-145
   if (message.notification_job_id) {
     jobCancelled = await cancelNotification(message.notification_job_id);
   }

   await supabase
     .from('messages')
     .update({ 
       is_read: true, 
       notification_job_id: null 
     })
     .eq('id', message_id);
   ```

2. **Job Cancellation** (`backend/lib/queue.js`)
   ```javascript
   // Lines 65-75
   async function cancelNotification(jobId) {
     const job = await notificationQueue.getJob(jobId);
     if (job) {
       await job.remove();
       return true;
     }
     return false;
   }
   ```

### Worker Processing (Idempotent)

```javascript
// backend/worker.js lines 25-45
async function processNotificationJob(job) {
  const { messageId } = job.data;
  
  // Re-check database state (idempotent safety)
  const { data: message } = await supabase
    .from('messages')
    .select('id, is_read, recipient_id, users(*)')
    .eq('id', messageId)
    .single();

  // Critical: Check if message was read after job was scheduled
  if (message.is_read) {
    return { status: 'skipped', reason: 'already_read' };
  }

  // Count current unread messages
  const { count: unreadCount } = await supabase
    .from('messages')
    .select('*', { count: 'exact', head: true })
    .eq('recipient_id', message.recipient_id)
    .eq('is_read', false);

  if (unreadCount > 0) {
    await sendUnreadNotification(
      message.users.email,
      message.users.name,
      unreadCount
    );
  }
}
```

## ⚖️ Trade-offs & Design Decisions

### 1. Job ID Storage in Database

**Decision**: Store BullMQ job IDs in the `messages.notification_job_id` column.

**Pros**:
- Enables precise job cancellation
- Simple to implement and understand
- Direct relationship between message and job

**Cons**:
- Potential race condition between DB write and job scheduling
- Job ID becomes stale if job is processed
- Additional database column required

**Alternative**: Use message ID as job ID, but this limits flexibility for multiple notifications per message.

### 2. Idempotent Worker Processing

**Decision**: Re-check message state in worker before sending notifications.

**Pros**:
- Handles race conditions gracefully
- Prevents duplicate notifications
- Safe for job retries

**Cons**:
- Additional database queries
- Slight performance overhead

**Critical Implementation**:
```javascript
// Always re-check is_read status
if (message.is_read) {
  return { status: 'skipped', reason: 'already_read' };
}
```

### 3. Unread Count vs. Single Message Notifications

**Decision**: Send total unread count rather than per-message notifications.

**Pros**:
- Reduces email volume
- More user-friendly experience
- Handles multiple rapid messages gracefully

**Cons**:
- Less granular notification information
- Requires counting query in worker

### 4. Console vs. SMTP Email Transport

**Decision**: Auto-detect email configuration and fall back to console transport.

**Pros**:
- Easy development and testing
- No external dependencies for demo
- Production-ready when SMTP configured

**Cons**:
- Requires environment variable management
- Different behavior in dev vs. prod

## 🚨 Reliability & Atomicity Issues

### Race Condition: DB Write vs. Job Scheduling

**Problem**: If the application crashes between message creation and job scheduling, the message exists but no notification is scheduled.

**Current Mitigation**: 
- Log errors but don't fail the request
- Worker idempotency prevents duplicate notifications

**Production Solution**: Implement outbox pattern:
```javascript
// Pseudo-code for outbox pattern
await supabase.rpc('create_message_with_notification', {
  message_data: { sender_id, recipient_id, body },
  delay_minutes: delayMinutes
});

// Separate process reads outbox table and schedules jobs
```

### Job Cancellation Failures

**Problem**: Job cancellation might fail if the job is already being processed.

**Current Mitigation**:
- Handle cancellation errors gracefully
- Worker re-checks message state regardless

**Production Solution**: 
- Implement job status tracking
- Use distributed locks for critical sections

### Database Connection Failures

**Problem**: Worker might fail to access database during job processing.

**Current Mitigation**:
- BullMQ automatic retry with exponential backoff
- Comprehensive error logging

**Production Solution**:
- Connection pooling and circuit breakers
- Dead letter queues for failed jobs
- Monitoring and alerting

## 🚀 Production Improvements

### 1. Transactional Guarantees

**Current**: Separate database and queue operations
**Improvement**: Implement transactional outbox pattern

```javascript
// Outbox table for reliable job scheduling
CREATE TABLE notification_outbox (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id uuid REFERENCES messages(id),
    scheduled_for timestamptz,
    processed boolean DEFAULT false,
    created_at timestamptz DEFAULT now()
);

// Background processor reads outbox and schedules jobs
```

### 2. Batch Notifications

**Current**: One job per message
**Improvement**: Batch notifications by user and time window

```javascript
// Schedule daily digest instead of individual notifications
const job = await notificationQueue.add(
  'daily-digest',
  { userId, date },
  { delay: calculateNextDigestTime() }
);
```

### 3. Enhanced Monitoring

**Current**: Console logging
**Improvement**: Structured logging and metrics

```javascript
// Add metrics collection
const metrics = {
  messages_created: new Counter('messages_created_total'),
  notifications_sent: new Counter('notifications_sent_total'),
  jobs_cancelled: new Counter('jobs_cancelled_total'),
  processing_duration: new Histogram('job_processing_duration_seconds')
};
```

### 4. Email Service Integration

**Current**: Nodemailer with SMTP
**Improvement**: Dedicated email service with templates

```javascript
// Use SendGrid, AWS SES, or similar
const emailService = {
  async sendNotification(recipient, unreadCount) {
    return await sendgrid.send({
      templateId: 'unread-notification',
      to: recipient.email,
      dynamicTemplateData: {
        name: recipient.name,
        unreadCount,
        unsubscribeUrl: generateUnsubscribeUrl(recipient.id)
      }
    });
  }
};
```

### 5. Horizontal Scaling

**Current**: Single worker process
**Improvement**: Multiple worker instances with Redis Cluster

```javascript
// Worker configuration for scaling
const worker = new Worker('notifications', processJob, {
  connection: redisCluster,
  concurrency: 10,
  limiter: {
    max: 100,
    duration: 60000 // Rate limiting
  }
});
```

## 🎯 Interview Discussion Points

### Technical Deep Dive

1. **Queue Management**: "How would you handle a scenario where Redis goes down and jobs are lost?"
   - **Answer**: Implement job persistence, use Redis Cluster for HA, add monitoring for queue health

2. **Scalability**: "How would this system handle 1 million messages per day?"
   - **Answer**: Horizontal worker scaling, database read replicas, batch processing, caching strategies

3. **Data Consistency**: "What happens if a user marks a message as read while the notification job is already running?"
   - **Answer**: Worker idempotency prevents duplicate notifications, job cancellation is best-effort

4. **Error Handling**: "How do you ensure notifications are eventually sent even if the worker crashes?"
   - **Answer**: BullMQ persistence, job retries with exponential backoff, dead letter queues

5. **Performance**: "How would you optimize the unread count query for users with thousands of messages?"
   - **Answer**: Database indexing, caching, materialized views, pagination

### System Design Considerations

- **Reliability**: Outbox pattern, circuit breakers, health checks
- **Observability**: Metrics, logging, distributed tracing
- **Security**: Rate limiting, input validation, authentication
- **User Experience**: Email preferences, unsubscribe options, digest modes

This implementation demonstrates production-ready patterns while maintaining simplicity for the take-home assessment scope.
