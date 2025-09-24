/**
 * DealNest Notification System - Frontend Demo
 * 
 * This is a minimal Next.js frontend that demonstrates the messaging system.
 * Users can create messages and mark them as read to test the notification flow.
 */

import { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export default function Home() {
  // Form states
  const [senderId, setSenderId] = useState('');
  const [recipientId, setRecipientId] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const [markReadMessageId, setMarkReadMessageId] = useState('');
  
  // UI states
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState(null);
  const [error, setError] = useState(null);
  const [demoUsers, setDemoUsers] = useState([]);
  const [copiedText, setCopiedText] = useState('');

  // Real user IDs from Supabase database
  const exampleUsers = [
    { id: 'fd937cf4-9c1c-4f36-9eba-72d679cc8b09', name: 'Alice Johnson', email: 'alice@example.com' },
    { id: 'c7f690df-d600-4da9-baba-57127b40cd36', name: 'Bob Smith', email: 'bob@example.com' },
    { id: 'bebc703a-f0e5-4bf4-960f-ff10fb133b11', name: 'Charlie Brown', email: 'charlie@example.com' }
  ];

  // Check API health on component mount
  useEffect(() => {
    checkApiHealth();
  }, []);

  const checkApiHealth = async () => {
    try {
      const response = await axios.get(`${API_URL}/health`);
      console.log('API Health:', response.data);
    } catch (error) {
      console.error('API Health Check Failed:', error.message);
      setError('Backend API is not responding. Make sure the server is running on port 3001.');
    }
  };

  // Copy to clipboard functionality
  const copyToClipboard = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(label);
      setTimeout(() => setCopiedText(''), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopiedText(label);
      setTimeout(() => setCopiedText(''), 2000);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResponse(null);

    try {
      const response = await axios.post(`${API_URL}/api/messages`, {
        sender_id: senderId,
        recipient_id: recipientId,
        body: messageBody
      });

      setResponse({
        type: 'message_sent',
        data: response.data
      });

      // Clear form
      setSenderId('');
      setRecipientId('');
      setMessageBody('');

    } catch (error) {
      setError(error.response?.data?.error || error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkRead = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResponse(null);

    try {
      const response = await axios.post(`${API_URL}/api/messages/mark-read`, {
        message_id: markReadMessageId
      });

      setResponse({
        type: 'message_marked_read',
        data: response.data
      });

      setMarkReadMessageId('');

    } catch (error) {
      setError(error.response?.data?.error || error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            DealNest Notification System
          </h1>
          <p className="text-gray-600">
            Demo interface for testing unread message notifications
          </p>
        </div>

        {/* Demo Users Reference */}
        <div className="card mb-8">
          <h2 className="text-xl font-semibold mb-4">Production User IDs</h2>
          <p className="text-sm text-gray-600 mb-4">
            Click on any UUID to copy it to your clipboard. These are the actual user IDs from the Supabase database.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {exampleUsers.map((user) => (
              <div key={user.id} className="bg-gray-50 p-3 rounded border hover:bg-gray-100 transition-colors">
                <div className="font-medium text-sm">{user.name}</div>
                <div className="text-xs text-gray-500 mb-2">{user.email}</div>
                <button
                  onClick={() => copyToClipboard(user.id, user.name)}
                  className="w-full text-left text-xs font-mono bg-white p-2 rounded border hover:bg-blue-50 hover:border-blue-300 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500"
                  title="Click to copy UUID"
                >
                  {user.id}
                </button>
                {copiedText === user.name && (
                  <div className="text-xs text-green-600 mt-1 font-medium">
                    ✓ Copied to clipboard!
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="mt-4 p-3 bg-green-50 rounded border border-green-200">
            <p className="text-sm text-green-800">
              <strong>✓ Production Ready:</strong> These are real user UUIDs from your Supabase database.
              Click any UUID to copy it instantly for testing.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Send Message Form */}
          <div className="card">
            <h2 className="text-xl font-semibold mb-4">Send Message</h2>
            <form onSubmit={handleSendMessage} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Sender ID
                </label>
                <input
                  type="text"
                  value={senderId}
                  onChange={(e) => setSenderId(e.target.value)}
                  placeholder="UUID of the sender"
                  className="input-field"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Recipient ID
                </label>
                <input
                  type="text"
                  value={recipientId}
                  onChange={(e) => setRecipientId(e.target.value)}
                  placeholder="UUID of the recipient"
                  className="input-field"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Message Body
                </label>
                <textarea
                  value={messageBody}
                  onChange={(e) => setMessageBody(e.target.value)}
                  placeholder="Enter your message here..."
                  rows={3}
                  className="input-field"
                  required
                />
              </div>
              
              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full"
              >
                {loading ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          </div>

          {/* Mark Read Form */}
          <div className="card">
            <h2 className="text-xl font-semibold mb-4">Mark Message as Read</h2>
            <form onSubmit={handleMarkRead} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Message ID
                </label>
                <input
                  type="text"
                  value={markReadMessageId}
                  onChange={(e) => setMarkReadMessageId(e.target.value)}
                  placeholder="UUID of the message to mark as read"
                  className="input-field"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  Copy the message ID from the response after sending a message
                </p>
              </div>
              
              <button
                type="submit"
                disabled={loading}
                className="btn-secondary w-full"
              >
                {loading ? 'Marking...' : 'Mark as Read'}
              </button>
            </form>
          </div>
        </div>

        {/* Response Display */}
        {(response || error) && (
          <div className="mt-8">
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                <h3 className="text-red-800 font-medium mb-2">Error</h3>
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}
            
            {response && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h3 className="text-green-800 font-medium mb-2">
                  {response.type === 'message_sent' ? 'Message Sent Successfully' : 'Message Marked as Read'}
                </h3>
                {response.type === 'message_sent' && response.data.message && (
                  <div className="mb-3">
                    <p className="text-sm text-green-700 mb-2">
                      <strong>Message ID:</strong> Click to copy for marking as read
                    </p>
                    <button
                      onClick={() => copyToClipboard(response.data.message.id, 'Message ID')}
                      className="text-xs font-mono bg-white p-2 rounded border hover:bg-blue-50 hover:border-blue-300 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500"
                      title="Click to copy Message ID"
                    >
                      {response.data.message.id}
                    </button>
                    {copiedText === 'Message ID' && (
                      <div className="text-xs text-green-600 mt-1 font-medium">
                        ✓ Message ID copied to clipboard!
                      </div>
                    )}
                  </div>
                )}
                <pre className="text-sm text-green-700 bg-white p-3 rounded border overflow-x-auto">
                  {JSON.stringify(response.data, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}

        {/* Instructions */}
        <div className="card mt-8">
          <h2 className="text-xl font-semibold mb-4">📋 How to Use This App</h2>
          <div className="space-y-4 text-sm">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-blue-900 font-medium mb-2">Let me walk you through testing the notification system:</p>
              
              <div className="space-y-3 text-blue-800">
                <div>
                  <span className="font-semibold">Step 1:</span> First, click on Alice's UUID above to copy it. Paste it in the "Sender ID" field.
                </div>
                
                <div>
                  <span className="font-semibold">Step 2:</span> Now click on Bob's UUID and paste it in the "Recipient ID" field.
                </div>
                
                <div>
                  <span className="font-semibold">Step 3:</span> Type any message you want in the message body - something like "Hey Bob, testing notifications!"
                </div>
                
                <div>
                  <span className="font-semibold">Step 4:</span> Hit "Send Message". You'll see a success response with a message ID.
                </div>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <p className="text-amber-900 font-medium mb-2">Now here's where it gets interesting - you have two choices:</p>
              
              <div className="space-y-3 text-amber-800">
                <div>
                  <span className="font-semibold">Option A - Let the notification send:</span> Just wait 2 minutes (Bob's delay setting). Watch your worker console - you'll see an email notification get printed out with Bob's unread message count.
                </div>
                
                <div>
                  <span className="font-semibold">Option B - Cancel the notification:</span> Click on the message ID in the response to copy it, paste it in the "Mark as Read" form, and click the button. This will cancel the pending notification - pretty cool, right?
                </div>
              </div>
            </div>

            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <p className="text-gray-900 font-medium mb-2">What you should see in your terminals:</p>
              
              <div className="space-y-2 text-gray-700 text-xs">
                <div>
                  <span className="font-mono bg-white px-2 py-1 rounded">Server Console:</span> "✅ Message created... ⏰ Notification scheduled..."
                </div>
                
                <div>
                  <span className="font-mono bg-white px-2 py-1 rounded">Worker Console:</span> Either "📨 EMAIL NOTIFICATION SENT" or "📖 Message already read, skipping"
                </div>
              </div>
            </div>

            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-green-900 font-medium mb-2">💡 My recommendation for testing:</p>
              <p className="text-green-800">Try both flows! Send one message and let it notify, then send another and immediately mark it as read. This shows off both the scheduling and cancellation features of the system.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
