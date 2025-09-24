/**
 * DealNest Notification Service - Main Server
 * 
 * This is the main Express server that handles HTTP requests for the messaging system.
 * It provides endpoints for creating messages and marking them as read, with automatic
 * notification scheduling via BullMQ.
 * 
 * To run: node server.js
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const messageRoutes = require('./routes/messages');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'dealnest-notification-service',
    timestamp: new Date().toISOString()
  });
});

// API routes
app.use('/api/messages', messageRoutes);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ 
    error: 'Endpoint not found',
    available_endpoints: [
      'GET /health',
      'POST /api/messages',
      'POST /api/messages/mark-read',
      'GET /api/messages/unread/:userId'
    ]
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Start server
app.listen(PORT, () => {
  console.log('\n🚀 DealNest Notification Service Started');
  console.log('=====================================');
  console.log(`📡 Server running on port ${PORT}`);
  console.log(`🌐 Health check: http://localhost:${PORT}/health`);
  console.log(`📨 Messages API: http://localhost:${PORT}/api/messages`);
  console.log('=====================================\n');
  
  // Validate environment variables
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) {
    console.warn('⚠️  Warning: Supabase configuration missing. Check your .env file.');
  }
  
  if (!process.env.REDIS_URL) {
    console.log('ℹ️  Using default Redis connection (localhost:6379)');
  }
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('🛑 Received SIGTERM, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('🛑 Received SIGINT, shutting down gracefully...');
  process.exit(0);
});

module.exports = app;
