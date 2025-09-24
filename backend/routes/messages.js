/**
 * Message Routes
 * 
 * This module defines the API endpoints for creating messages and marking them as read.
 * It handles the core business logic of scheduling and cancelling notification jobs.
 */

const express = require('express');
const Joi = require('joi');
const supabase = require('../lib/supabase');
const { scheduleNotification, cancelNotification } = require('../lib/queue');

const router = express.Router();

// Validation schemas
const createMessageSchema = Joi.object({
  sender_id: Joi.string().uuid().required(),
  recipient_id: Joi.string().uuid().required(),
  body: Joi.string().min(1).max(1000).required()
});

const markReadSchema = Joi.object({
  message_id: Joi.string().uuid().required()
});

/**
 * POST /messages
 * Create a new message and schedule notification
 */
router.post('/', async (req, res) => {
  try {
    // Validate input
    const { error, value } = createMessageSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: 'Validation failed',
        details: error.details[0].message
      });
    }

    const { sender_id, recipient_id, body } = value;

    // Verify sender and recipient exist
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select('id, email, name, notification_delay_minutes')
      .in('id', [sender_id, recipient_id]);

    if (usersError) {
      console.error('Database error fetching users:', usersError);
      return res.status(500).json({ error: 'Database error' });
    }

    if (users.length !== 2) {
      return res.status(400).json({ 
        error: 'Invalid sender_id or recipient_id' 
      });
    }

    const recipient = users.find(u => u.id === recipient_id);
    const sender = users.find(u => u.id === sender_id);

    // Create message in database
    const { data: message, error: messageError } = await supabase
      .from('messages')
      .insert({
        sender_id,
        recipient_id,
        body
      })
      .select()
      .single();

    if (messageError) {
      console.error('Database error creating message:', messageError);
      return res.status(500).json({ error: 'Failed to create message' });
    }

    // Schedule notification job
    const delayMinutes = recipient.notification_delay_minutes || 1;
    const delayMs = delayMinutes * 60 * 1000;
    
    const jobId = await scheduleNotification(message.id, delayMs);

    // Update message with job ID
    const { error: updateError } = await supabase
      .from('messages')
      .update({ notification_job_id: jobId })
      .eq('id', message.id);

    if (updateError) {
      console.error('Failed to update message with job ID:', updateError);
      // Note: We don't return an error here since the message was created successfully
      // The notification will still work, we just can't cancel it if needed
    }

    console.log(`✅ Message created: ${message.id} from ${sender.name} to ${recipient.name}`);
    console.log(`⏰ Notification scheduled for ${delayMinutes} minute(s) (Job ID: ${jobId})`);

    res.status(201).json({
      message: {
        ...message,
        notification_job_id: jobId
      },
      scheduled_notification: {
        job_id: jobId,
        delay_minutes: delayMinutes,
        will_send_at: new Date(Date.now() + delayMs).toISOString()
      }
    });

  } catch (error) {
    console.error('Error creating message:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /messages/mark-read
 * Mark a message as read and cancel pending notification
 */
router.post('/mark-read', async (req, res) => {
  try {
    // Validate input
    const { error, value } = markReadSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: 'Validation failed',
        details: error.details[0].message
      });
    }

    const { message_id } = value;

    // Fetch the message
    const { data: message, error: fetchError } = await supabase
      .from('messages')
      .select('id, is_read, notification_job_id, recipient_id, sender_id')
      .eq('id', message_id)
      .single();

    if (fetchError) {
      if (fetchError.code === 'PGRST116') {
        return res.status(404).json({ error: 'Message not found' });
      }
      console.error('Database error fetching message:', fetchError);
      return res.status(500).json({ error: 'Database error' });
    }

    // Check if already read
    if (message.is_read) {
      return res.status(200).json({
        message: 'Message was already marked as read',
        message_id: message.id
      });
    }

    // Cancel notification job if exists
    let jobCancelled = false;
    if (message.notification_job_id) {
      jobCancelled = await cancelNotification(message.notification_job_id);
    }

    // Mark message as read and clear job ID
    const { data: updatedMessage, error: updateError } = await supabase
      .from('messages')
      .update({ 
        is_read: true, 
        notification_job_id: null 
      })
      .eq('id', message_id)
      .select()
      .single();

    if (updateError) {
      console.error('Database error updating message:', updateError);
      return res.status(500).json({ error: 'Failed to mark message as read' });
    }

    console.log(`📖 Message ${message_id} marked as read`);
    if (jobCancelled) {
      console.log(`🚫 Notification job ${message.notification_job_id} cancelled`);
    }

    res.status(200).json({
      message: 'Message marked as read successfully',
      data: updatedMessage,
      notification_cancelled: jobCancelled
    });

  } catch (error) {
    console.error('Error marking message as read:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /messages/unread/:userId
 * Get unread message count for a user (helper endpoint for testing)
 */
router.get('/unread/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const { count, error } = await supabase
      .from('messages')
      .select('*', { count: 'exact', head: true })
      .eq('recipient_id', userId)
      .eq('is_read', false);

    if (error) {
      console.error('Database error counting unread messages:', error);
      return res.status(500).json({ error: 'Database error' });
    }

    res.json({ 
      user_id: userId,
      unread_count: count || 0 
    });

  } catch (error) {
    console.error('Error getting unread count:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
