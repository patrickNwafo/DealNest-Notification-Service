/**
 * Message API Tests
 * 
 * Tests for the message creation and mark-read endpoints.
 * These tests mock external dependencies (Supabase, BullMQ) to focus on business logic.
 */

const request = require('supertest');
const app = require('../server');

// Mock dependencies
jest.mock('../lib/supabase');
jest.mock('../lib/queue');
jest.mock('../lib/email');

const mockSupabase = require('../lib/supabase');
const mockQueue = require('../lib/queue');

describe('Message API', () => {
  beforeEach(() => {
    // Reset mocks before each test
    jest.clearAllMocks();
  });

  describe('POST /api/messages', () => {
    const validMessageData = {
      sender_id: '123e4567-e89b-12d3-a456-426614174000',
      recipient_id: '123e4567-e89b-12d3-a456-426614174001',
      body: 'Test message body'
    };

    it('should create a message and schedule notification', async () => {
      // Mock Supabase responses
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          in: jest.fn().mockResolvedValue({
            data: [
              { id: validMessageData.sender_id, email: 'sender@test.com', name: 'Sender', notification_delay_minutes: 1 },
              { id: validMessageData.recipient_id, email: 'recipient@test.com', name: 'Recipient', notification_delay_minutes: 2 }
            ],
            error: null
          })
        }),
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: {
                id: 'message-uuid',
                ...validMessageData,
                is_read: false,
                created_at: new Date().toISOString()
              },
              error: null
            })
          })
        }),
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({ error: null })
        })
      });

      // Mock queue scheduling
      mockQueue.scheduleNotification.mockResolvedValue('job-123');

      const response = await request(app)
        .post('/api/messages')
        .send(validMessageData)
        .expect(201);

      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('scheduled_notification');
      expect(response.body.scheduled_notification.job_id).toBe('job-123');
      expect(response.body.scheduled_notification.delay_minutes).toBe(2);

      // Verify Supabase calls
      expect(mockSupabase.from).toHaveBeenCalledWith('users');
      expect(mockSupabase.from).toHaveBeenCalledWith('messages');

      // Verify job scheduling
      expect(mockQueue.scheduleNotification).toHaveBeenCalledWith('message-uuid', 120000); // 2 minutes in ms
    });

    it('should return 400 for invalid input', async () => {
      const invalidData = {
        sender_id: 'invalid-uuid',
        recipient_id: validMessageData.recipient_id,
        body: ''
      };

      const response = await request(app)
        .post('/api/messages')
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('error', 'Validation failed');
    });

    it('should return 400 for non-existent users', async () => {
      // Mock Supabase to return only one user (missing sender or recipient)
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          in: jest.fn().mockResolvedValue({
            data: [
              { id: validMessageData.sender_id, email: 'sender@test.com', name: 'Sender', notification_delay_minutes: 1 }
            ],
            error: null
          })
        })
      });

      const response = await request(app)
        .post('/api/messages')
        .send(validMessageData)
        .expect(400);

      expect(response.body).toHaveProperty('error', 'Invalid sender_id or recipient_id');
    });

    it('should handle database errors gracefully', async () => {
      // Mock Supabase to return an error
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          in: jest.fn().mockResolvedValue({
            data: null,
            error: { message: 'Database connection failed' }
          })
        })
      });

      const response = await request(app)
        .post('/api/messages')
        .send(validMessageData)
        .expect(500);

      expect(response.body).toHaveProperty('error', 'Database error');
    });
  });

  describe('POST /api/messages/mark-read', () => {
    const messageId = '123e4567-e89b-12d3-a456-426614174002';

    it('should mark message as read and cancel notification', async () => {
      // Mock Supabase responses
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: {
                id: messageId,
                is_read: false,
                notification_job_id: 'job-123',
                recipient_id: 'recipient-uuid',
                sender_id: 'sender-uuid'
              },
              error: null
            })
          })
        }),
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: {
                  id: messageId,
                  is_read: true,
                  notification_job_id: null
                },
                error: null
              })
            })
          })
        })
      });

      // Mock job cancellation
      mockQueue.cancelNotification.mockResolvedValue(true);

      const response = await request(app)
        .post('/api/messages/mark-read')
        .send({ message_id: messageId })
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Message marked as read successfully');
      expect(response.body).toHaveProperty('notification_cancelled', true);

      // Verify job cancellation was called
      expect(mockQueue.cancelNotification).toHaveBeenCalledWith('job-123');
    });

    it('should handle already read messages', async () => {
      // Mock message that is already read
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: {
                id: messageId,
                is_read: true,
                notification_job_id: null,
                recipient_id: 'recipient-uuid',
                sender_id: 'sender-uuid'
              },
              error: null
            })
          })
        })
      });

      const response = await request(app)
        .post('/api/messages/mark-read')
        .send({ message_id: messageId })
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Message was already marked as read');

      // Verify job cancellation was not called
      expect(mockQueue.cancelNotification).not.toHaveBeenCalled();
    });

    it('should return 404 for non-existent message', async () => {
      // Mock Supabase to return not found error
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: null,
              error: { code: 'PGRST116' } // Supabase not found error code
            })
          })
        })
      });

      const response = await request(app)
        .post('/api/messages/mark-read')
        .send({ message_id: messageId })
        .expect(404);

      expect(response.body).toHaveProperty('error', 'Message not found');
    });

    it('should return 400 for invalid message ID', async () => {
      const response = await request(app)
        .post('/api/messages/mark-read')
        .send({ message_id: 'invalid-uuid' })
        .expect(400);

      expect(response.body).toHaveProperty('error', 'Validation failed');
    });
  });

  describe('GET /api/messages/unread/:userId', () => {
    const userId = '123e4567-e89b-12d3-a456-426614174003';

    it('should return unread message count', async () => {
      // Mock Supabase count query
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockResolvedValue({
              count: 5,
              error: null
            })
          })
        })
      });

      const response = await request(app)
        .get(`/api/messages/unread/${userId}`)
        .expect(200);

      expect(response.body).toEqual({
        user_id: userId,
        unread_count: 5
      });
    });

    it('should return 0 for users with no unread messages', async () => {
      // Mock Supabase count query returning 0
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockResolvedValue({
              count: 0,
              error: null
            })
          })
        })
      });

      const response = await request(app)
        .get(`/api/messages/unread/${userId}`)
        .expect(200);

      expect(response.body).toEqual({
        user_id: userId,
        unread_count: 0
      });
    });
  });
});
