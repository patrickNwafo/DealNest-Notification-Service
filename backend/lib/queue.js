/**
 * BullMQ Queue Configuration
 * 
 * This module sets up the Redis connection and BullMQ queue for handling
 * delayed notification jobs. The queue is used to schedule email notifications
 * that can be cancelled if messages are read before the delay expires.
 */

const { Queue, Worker } = require('bullmq');
const Redis = require('ioredis');

// Parse Redis URL or use default localhost connection
const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
const redisConfig = redisUrl.startsWith('redis://') 
  ? { url: redisUrl }
  : { host: 'localhost', port: 6379 };

// Create Redis connection for BullMQ
const redis = new Redis(redisConfig);

// Handle Redis connection events
redis.on('connect', () => {
  console.log('✅ Connected to Redis');
});

redis.on('error', (err) => {
  console.error('❌ Redis connection error:', err.message);
});

// Create the notifications queue
const notificationQueue = new Queue('notifications', {
  connection: redis,
  defaultJobOptions: {
    removeOnComplete: 10, // Keep last 10 completed jobs for debugging
    removeOnFail: 50,     // Keep last 50 failed jobs for debugging
    attempts: 3,          // Retry failed jobs up to 3 times
    backoff: {
      type: 'exponential',
      delay: 2000,        // Start with 2 second delay, then exponential backoff
    },
  },
});

/**
 * Schedule a notification job with delay
 * @param {string} messageId - The message ID to send notification for
 * @param {number} delayMs - Delay in milliseconds before sending notification
 * @returns {Promise<string>} Job ID for cancellation
 */
async function scheduleNotification(messageId, delayMs) {
  const job = await notificationQueue.add(
    'send-notification',
    { messageId },
    { delay: delayMs }
  );
  
  console.log(`📅 Scheduled notification job ${job.id} for message ${messageId} with ${delayMs}ms delay`);
  return job.id;
}

/**
 * Cancel a scheduled notification job
 * @param {string} jobId - The job ID to cancel
 * @returns {Promise<boolean>} True if job was cancelled, false if not found
 */
async function cancelNotification(jobId) {
  try {
    const job = await notificationQueue.getJob(jobId);
    if (job) {
      await job.remove();
      console.log(`🚫 Cancelled notification job ${jobId}`);
      return true;
    } else {
      console.log(`⚠️  Job ${jobId} not found (may have already been processed)`);
      return false;
    }
  } catch (error) {
    console.error(`❌ Error cancelling job ${jobId}:`, error.message);
    return false;
  }
}

module.exports = {
  notificationQueue,
  scheduleNotification,
  cancelNotification,
  redis
};
