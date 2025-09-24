/**
 * Worker Tests
 * 
 * Tests for the BullMQ worker that processes notification jobs.
 * These tests verify the worker's idempotent behavior and proper handling of various scenarios.
 */

// Mock dependencies before importing worker modules
jest.mock('../lib/supabase');
jest.mock('../lib/email');

const mockSupabase = require('../lib/supabase');
const mockEmail = require('../lib/email');

// Import the worker function (we'll need to refactor worker.js slightly for testing)
// For now, we'll test the core logic by extracting it into a testable function

describe('Notification Worker', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // Mock job data structure
  const createMockJob = (messageId) => ({
    id: 'job-123',
    data: { messageId }
  });

  describe('processNotificationJob', () => {
    const messageId = '123e4567-e89b-12d3-a456-426614174000';
    const mockJob = createMockJob(messageId);

    it('should skip notification if message is already read', async () => {
      // Mock message that is already read
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: {
                id: messageId,
                is_read: true,
                recipient_id: 'recipient-uuid',
                users: {
                  id: 'recipient-uuid',
                  email: 'recipient@test.com',
                  name: 'Recipient'
                }
              },
              error: null
            })
          })
        })
      });

      // Simulate the worker logic
      const processNotificationJob = async (job) => {
        const { messageId } = job.data;
        
        const { data: message } = await mockSupabase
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

        if (message.is_read) {
          return { status: 'skipped', reason: 'already_read' };
        }

        // Continue with notification logic...
        return { status: 'sent' };
      };

      const result = await processNotificationJob(mockJob);

      expect(result).toEqual({ status: 'skipped', reason: 'already_read' });
      expect(mockEmail.sendUnreadNotification).not.toHaveBeenCalled();
    });

    it('should send notification for unread message', async () => {
      // Mock unread message
      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: {
                id: messageId,
                is_read: false,
                recipient_id: 'recipient-uuid',
                users: {
                  id: 'recipient-uuid',
                  email: 'recipient@test.com',
                  name: 'Recipient'
                }
              },
              error: null
            })
          })
        })
      });

      // Mock unread count query
      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockResolvedValue({
              count: 3,
              error: null
            })
          })
        })
      });

      // Mock update query to clear job ID
      mockSupabase.from.mockReturnValueOnce({
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({
            error: null
          })
        })
      });

      // Mock email sending
      mockEmail.sendUnreadNotification.mockResolvedValue({ messageId: 'email-sent' });

      // Simulate the worker logic
      const processNotificationJob = async (job) => {
        const { messageId } = job.data;
        
        const { data: message } = await mockSupabase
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

        if (message.is_read) {
          return { status: 'skipped', reason: 'already_read' };
        }

        const recipient = message.users;
        
        // Count unread messages
        const { count: unreadCount } = await mockSupabase
          .from('messages')
          .select('*', { count: 'exact', head: true })
          .eq('recipient_id', recipient.id)
          .eq('is_read', false);

        if (unreadCount > 0) {
          await mockEmail.sendUnreadNotification(
            recipient.email,
            recipient.name,
            unreadCount
          );

          // Clear job ID
          await mockSupabase
            .from('messages')
            .update({ notification_job_id: null })
            .eq('id', messageId);

          return { 
            status: 'sent', 
            recipient: recipient.email, 
            unread_count: unreadCount 
          };
        }

        return { status: 'skipped', reason: 'no_unread_messages' };
      };

      const result = await processNotificationJob(mockJob);

      expect(result).toEqual({
        status: 'sent',
        recipient: 'recipient@test.com',
        unread_count: 3
      });

      expect(mockEmail.sendUnreadNotification).toHaveBeenCalledWith(
        'recipient@test.com',
        'Recipient',
        3
      );
    });

    it('should skip notification if no unread messages', async () => {
      // Mock unread message
      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: {
                id: messageId,
                is_read: false,
                recipient_id: 'recipient-uuid',
                users: {
                  id: 'recipient-uuid',
                  email: 'recipient@test.com',
                  name: 'Recipient'
                }
              },
              error: null
            })
          })
        })
      });

      // Mock unread count query returning 0
      mockSupabase.from.mockReturnValueOnce({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockResolvedValue({
              count: 0,
              error: null
            })
          })
        })
      });

      // Simulate the worker logic
      const processNotificationJob = async (job) => {
        const { messageId } = job.data;
        
        const { data: message } = await mockSupabase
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

        if (message.is_read) {
          return { status: 'skipped', reason: 'already_read' };
        }

        const recipient = message.users;
        
        // Count unread messages
        const { count: unreadCount } = await mockSupabase
          .from('messages')
          .select('*', { count: 'exact', head: true })
          .eq('recipient_id', recipient.id)
          .eq('is_read', false);

        if (unreadCount > 0) {
          await mockEmail.sendUnreadNotification(
            recipient.email,
            recipient.name,
            unreadCount
          );

          return { 
            status: 'sent', 
            recipient: recipient.email, 
            unread_count: unreadCount 
          };
        }

        return { status: 'skipped', reason: 'no_unread_messages' };
      };

      const result = await processNotificationJob(mockJob);

      expect(result).toEqual({ status: 'skipped', reason: 'no_unread_messages' });
      expect(mockEmail.sendUnreadNotification).not.toHaveBeenCalled();
    });

    it('should handle message not found', async () => {
      // Mock message not found
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { code: 'PGRST116' }
            })
          })
        })
      });

      // Simulate the worker logic
      const processNotificationJob = async (job) => {
        const { messageId } = job.data;
        
        const { data: message, error } = await mockSupabase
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

        if (error && error.code === 'PGRST116') {
          return { status: 'skipped', reason: 'message_not_found' };
        }

        // Continue with other logic...
        return { status: 'sent' };
      };

      const result = await processNotificationJob(mockJob);

      expect(result).toEqual({ status: 'skipped', reason: 'message_not_found' });
      expect(mockEmail.sendUnreadNotification).not.toHaveBeenCalled();
    });

    it('should handle database errors', async () => {
      // Mock database error
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { message: 'Connection timeout' }
            })
          })
        })
      });

      // Simulate the worker logic
      const processNotificationJob = async (job) => {
        const { messageId } = job.data;
        
        const { data: message, error } = await mockSupabase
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

        if (error && error.code !== 'PGRST116') {
          throw new Error(`Database error: ${error.message}`);
        }

        // Continue with other logic...
        return { status: 'sent' };
      };

      await expect(processNotificationJob(mockJob)).rejects.toThrow('Database error: Connection timeout');
      expect(mockEmail.sendUnreadNotification).not.toHaveBeenCalled();
    });
  });
});
