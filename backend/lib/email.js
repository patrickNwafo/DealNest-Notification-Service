/**
 * Email Service
 * 
 * This module handles sending email notifications using nodemailer.
 * It supports both console transport (for development/testing) and SMTP transport
 * (for production). The transport is automatically selected based on environment variables.
 */

const nodemailer = require('nodemailer');

// Create email transporter based on environment configuration
function createTransporter() {
  // Only use SMTP if explicitly enabled AND all credentials are provided
  const useSmtp = process.env.USE_SMTP === 'true' && 
                  process.env.SMTP_HOST && 
                  process.env.SMTP_USER && 
                  process.env.SMTP_PASS;
  
  if (useSmtp) {
    console.log('📧 Using SMTP transport for emails');
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT) || 587,
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  } else {
    // Use console transport for development/testing (default)
    console.log('🖥️  Using console transport for emails (development mode)');
    return nodemailer.createTransport({
      streamTransport: true,
      newline: 'unix',
      buffer: true
    });
  }
}

const transporter = createTransporter();

/**
 * Send unread message notification email
 * @param {string} recipientEmail - Email address to send notification to
 * @param {string} recipientName - Name of the recipient
 * @param {number} unreadCount - Number of unread messages
 * @returns {Promise<void>}
 */
async function sendUnreadNotification(recipientEmail, recipientName, unreadCount) {
  const fromEmail = process.env.FROM_EMAIL || 'noreply@dealnest.com';
  const subject = `You have ${unreadCount} unread message${unreadCount > 1 ? 's' : ''} - DealNest`;

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #333;">Hello ${recipientName || 'there'}!</h2>
      <p>You have <strong>${unreadCount}</strong> unread message${unreadCount > 1 ? 's' : ''} waiting for you on DealNest.</p>
      <p>Please log in to your account to read your messages.</p>
      <hr style="border: 1px solid #eee; margin: 20px 0;">
      <p style="color: #666; font-size: 12px;">
        This is an automated notification from DealNest. 
        You can adjust your notification settings in your account preferences.
      </p>
    </div>
  `;

  const textBody = `
Hello ${recipientName || 'there'}!

You have ${unreadCount} unread message${unreadCount > 1 ? 's' : ''} waiting for you on DealNest.

Please log in to your account to read your messages.

---
This is an automated notification from DealNest.
You can adjust your notification settings in your account preferences.
  `;

  const mailOptions = {
    from: fromEmail,
    to: recipientEmail,
    subject: subject,
    text: textBody,
    html: htmlBody,
  };

  try {
    const info = await transporter.sendMail(mailOptions);

    // For console transport, log the email content
    if (!process.env.SMTP_HOST) {
      console.log('\n📨 EMAIL NOTIFICATION SENT (Console Mode):');
      console.log('=====================================');
      console.log(`To: ${recipientEmail}`);
      console.log(`Subject: ${subject}`);
      console.log('Body:');
      console.log(textBody);
      console.log('=====================================\n');
    } else {
      console.log(`📧 Email sent successfully to ${recipientEmail}. Message ID: ${info.messageId}`);
    }

    return info;
  } catch (error) {
    console.error('❌ Failed to send email:', error.message);
    throw error;
  }
}

module.exports = {
  sendUnreadNotification,
  transporter
};
