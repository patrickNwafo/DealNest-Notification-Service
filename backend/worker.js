/**
 * DealNest Notification Worker
 * 
 * This is the BullMQ worker that processes delayed notification jobs.
 * It checks if messages are still unread and sends email notifications accordingly.
 * The worker is idempotent and re-checks database state before taking action.
 * 
 * To run: node worker.js
 */

require('dotenv').config();
const { Worker } = require('bullmq');
const supabase = require('./lib/supabase');
const { sendUnreadNotification } = require('./lib/email');
const { redis } = require('./lib/queue');

/**
 * Process notification job
 * This function is called for each job in the notifications queue
 */
async function processNotificationJob(job) {
  const { messageId } = job.data;
  
  console.log(`🔄 Processing notification job ${job.id} for message ${messageId}`);

  try {
    // Re-fetch message from database to check current state
    const { data: message, error: messageError } = await supabase
      .from('messages')
      .select(`
        id,
        is_read,
        recipient_id,
        sender_id,
        body,
        created_at,
        users!messages_recipient_id_fkey (
          id,
          email,
          name
        )
      `)
      .eq('id', messageId)
      .single();

    if (messageError) {
      if (messageError.code === 'PGRST116') {
        console.log(`⚠️  Message ${messageId} not found, skipping notification`);
        return { status: 'skipped', reason: 'message_not_found' };
      }
      throw new Error(`Database error: ${messageError.message}`);
    }

    // Check if message has been read (idempotent check)
    if (message.is_read) {
      console.log(`📖 Message ${messageId} already read, skipping notification`);
      return { status: 'skipped', reason: 'already_read' };
    }

    const recipient = message.users;
    if (!recipient) {
      console.error(`❌ Recipient not found for message ${messageId}`);
      return { status: 'failed', reason: 'recipient_not_found' };
    }

    // Count total unread messages for the recipient
    const { count: unreadCount, error: countError } = await supabase
      .from('messages')
      .select('*', { count: 'exact', head: true })
      .eq('recipient_id', recipient.id)
      .eq('is_read', false);

    if (countError) {
      throw new Error(`Error counting unread messages: ${countError.message}`);
    }

    // Send notification if there are unread messages
    if (unreadCount > 0) {
      await sendUnreadNotification(
        recipient.email,
        recipient.name,
        unreadCount
      );

      // Clear the notification_job_id since the job is now complete
      const { error: updateError } = await supabase
        .from('messages')
        .update({ notification_job_id: null })
        .eq('id', messageId);

      if (updateError) {
        console.warn(`⚠️  Failed to clear job ID for message ${messageId}:`, updateError.message);
        // Don't fail the job for this, as the notification was sent successfully
      }

      console.log(`✅ Notification sent to ${recipient.email} for ${unreadCount} unread message(s)`);
      return { 
        status: 'sent', 
        recipient: recipient.email, 
        unread_count: unreadCount 
      };
    } else {
      console.log(`ℹ️  No unread messages found for recipient ${recipient.id}`);
      return { status: 'skipped', reason: 'no_unread_messages' };
    }

  } catch (error) {
    console.error(`❌ Error processing notification job ${job.id}:`, error.message);
    throw error; // Re-throw to trigger BullMQ retry mechanism
  }
}

// Create the worker
const worker = new Worker('notifications', processNotificationJob, {
  connection: redis,
  concurrency: 5, // Process up to 5 jobs concurrently
});

// Worker event handlers
worker.on('ready', () => {
  console.log('\n🔧 DealNest Notification Worker Started');
  console.log('=====================================');
  console.log('👷 Worker is ready and waiting for jobs...');
  console.log('📋 Queue: notifications');
  console.log('🔄 Concurrency: 5');
  console.log('=====================================\n');
});

worker.on('completed', (job, result) => {
  console.log(`✅ Job ${job.id} completed:`, result);
});

worker.on('failed', (job, err) => {
  console.error(`❌ Job ${job?.id} failed:`, err.message);
});

worker.on('error', (err) => {
  console.error('🚨 Worker error:', err.message);
});

// Graceful shutdown
async function gracefulShutdown() {
  console.log('\n🛑 Shutting down worker gracefully...');
  
  try {
    await worker.close();
    await redis.disconnect();
    console.log('✅ Worker shutdown complete');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during shutdown:', error.message);
    process.exit(1);
  }
}

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('🚨 Uncaught Exception:', error);
  gracefulShutdown();
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('🚨 Unhandled Rejection at:', promise, 'reason:', reason);
  gracefulShutdown();
});
