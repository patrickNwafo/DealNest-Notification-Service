# 🚨 Fix Email SMTP Timeout Issue

## Problem
Your worker is trying to send real emails via SMTP instead of using console output, causing connection timeouts.

## Quick Fix

### Option 1: Update your .env file (Recommended)
Add this line to your `backend/.env` file:
```env
USE_SMTP=false
```

### Option 2: Remove SMTP variables from .env
Remove or comment out these lines in your `backend/.env`:
```env
# SMTP_HOST=...
# SMTP_PORT=...
# SMTP_USER=...
# SMTP_PASS=...
```

### Option 3: Restart with clean environment
```bash
# Stop your worker (Ctrl+C)
cd backend
cp .env.example .env
# Edit .env with only your Supabase credentials
npm run worker
```

## What Changed
I updated the email service to require `USE_SMTP=true` to enable real email sending. By default, it now uses console transport for development.

## Expected Result
After the fix, you should see:
```
🖥️  Using console transport for emails (development mode)
📨 EMAIL NOTIFICATION SENT (Console Mode):
=====================================
To: bob@example.com
Subject: You have 1 unread message - DealNest
...
```

Instead of SMTP connection errors.

## For Assessment Demo
This console output is perfect for demonstrating the notification system without needing real email configuration!
