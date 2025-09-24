-- DealNest Unread Message Notification Service
-- Database Schema for Supabase (PostgreSQL)
-- Run this in your Supabase SQL Editor

-- Create users table
CREATE TABLE users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text NOT NULL UNIQUE,
    name text,
    notification_delay_minutes int DEFAULT 1,
    created_at timestamptz DEFAULT now()
);

-- Create messages table
CREATE TABLE messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id uuid REFERENCES users(id) ON DELETE CASCADE,
    recipient_id uuid REFERENCES users(id) ON DELETE CASCADE,
    body text NOT NULL,
    is_read boolean DEFAULT false,
    created_at timestamptz DEFAULT now(),
    notification_job_id text -- Store BullMQ job ID for cancellation
);

-- Create index for efficient unread message queries
CREATE INDEX idx_messages_recipient_unread ON messages(recipient_id, is_read);

-- Insert demo users for testing
INSERT INTO users (email, name, notification_delay_minutes) VALUES
    ('alice@example.com', 'Alice Johnson', 1),
    ('bob@example.com', 'Bob Smith', 2),
    ('charlie@example.com', 'Charlie Brown', 3);

-- Display the created users for reference
SELECT id, email, name, notification_delay_minutes FROM users;
