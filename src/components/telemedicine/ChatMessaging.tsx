import React, { useState, useEffect, useRef } from 'react';
import { Send, Paperclip, Image as ImageIcon } from 'lucide-react';
import { useTelemedicineStore } from '../../store/telemedicineStore';
import { useAuthStore } from '../../store/authStore';

interface ChatMessagingProps {
  sessionId: string;
}

export function ChatMessaging({ sessionId }: ChatMessagingProps) {
  const [message, setMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { messages, sendMessage, fetchSessionMessages } = useTelemedicineStore();
  const { user } = useAuthStore();

  useEffect(() => {
    fetchSessionMessages(sessionId);

    const subscription = window.setInterval(() => {
      fetchSessionMessages(sessionId);
    }, 3000);

    return () => clearInterval(subscription);
  }, [sessionId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    await sendMessage(sessionId, message);
    setMessage('');
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-lg shadow-sm border border-gray-200">
      <div className="border-b border-gray-200 p-4">
        <h3 className="text-lg font-semibold text-gray-900">Chat</h3>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => {
          const isOwn = msg.sender_id === user?.id;
          return (
            <div
              key={msg.id}
              className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-[70%] ${isOwn ? 'order-2' : 'order-1'}`}>
                <div
                  className={`rounded-lg px-4 py-2 ${
                    isOwn
                      ? 'bg-blue-600 text-white'
                      : msg.is_ai_response
                      ? 'bg-purple-100 text-purple-900 border border-purple-200'
                      : 'bg-gray-100 text-gray-900'
                  }`}
                >
                  {msg.is_ai_response && (
                    <div className="text-xs font-semibold mb-1 opacity-75">
                      AI Assistant
                    </div>
                  )}
                  <p className="text-sm whitespace-pre-wrap break-words">{msg.content}</p>
                  {msg.file_url && (
                    <div className="mt-2">
                      {msg.message_type === 'image' ? (
                        <img
                          src={msg.file_url}
                          alt="Shared image"
                          className="rounded max-w-full h-auto"
                        />
                      ) : (
                        <a
                          href={msg.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs underline"
                        >
                          View attachment
                        </a>
                      )}
                    </div>
                  )}
                </div>
                <div
                  className={`text-xs text-gray-500 mt-1 ${
                    isOwn ? 'text-right' : 'text-left'
                  }`}
                >
                  {formatTime(msg.created_at)}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSend} className="border-t border-gray-200 p-4">
        <div className="flex items-end gap-2">
          <button
            type="button"
            className="p-2 text-gray-600 hover:text-gray-900 transition-colors"
            title="Attach file"
          >
            <Paperclip className="w-5 h-5" />
          </button>
          <button
            type="button"
            className="p-2 text-gray-600 hover:text-gray-900 transition-colors"
            title="Send image"
          >
            <ImageIcon className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend(e);
                }
              }}
              placeholder="Type a message..."
              rows={1}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>
          <button
            type="submit"
            disabled={!message.trim()}
            className="p-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </form>
    </div>
  );
}
