/**
 * Jest Test Setup
 * 
 * This file configures the test environment for the DealNest notification service.
 * It sets up environment variables and common test utilities.
 */

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = 'https://test.supabase.co';
process.env.SUPABASE_SERVICE_KEY = 'test-service-key';
process.env.REDIS_URL = 'redis://localhost:6379';
process.env.PORT = '3002';

// Increase timeout for integration tests
jest.setTimeout(10000);
