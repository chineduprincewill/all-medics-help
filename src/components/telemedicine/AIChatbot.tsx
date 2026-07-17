import React, { useState, useEffect, useRef } from 'react';
import { Send, Bot, User, Sparkles } from 'lucide-react';
import { useTelemedicineStore } from '../../store/telemedicineStore';

export function AIChatbot() {
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const {
    currentChatbotConversation,
    chatbotMessages,
    createChatbotConversation,
    sendChatbotMessage,
    setCurrentChatbotConversation,
    fetchChatbotMessages,
  } = useTelemedicineStore();

  useEffect(() => {
    initConversation();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [chatbotMessages]);

  const initConversation = async () => {
    if (!currentChatbotConversation) {
      const conversation = await createChatbotConversation();
      if (conversation) {
        setCurrentChatbotConversation(conversation);

        setTimeout(() => {
          sendChatbotMessage(
            conversation.id,
            "Hello! I'm your AI health assistant. I can help you with:\n\n• Understanding your symptoms\n• General health advice\n• Medication information\n• Scheduling appointments\n• Navigation through our services\n\nHow can I assist you today?"
          );
        }, 500);
      }
    } else {
      fetchChatbotMessages(currentChatbotConversation.id);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !currentChatbotConversation) return;

    const userMessage = message;
    setMessage('');
    setIsTyping(true);

    await sendChatbotMessage(currentChatbotConversation.id, userMessage);

    setTimeout(() => {
      setIsTyping(false);
    }, 1500);
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const quickActions = [
    'Check my symptoms',
    'Book an appointment',
    'Medication reminders',
    'Health tips',
  ];

  const handleQuickAction = (action: string) => {
    setMessage(action);
  };

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-purple-50 to-blue-50 rounded-lg shadow-lg border border-purple-200">
      <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-6 rounded-t-lg">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-white/20 rounded-full backdrop-blur-sm">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-bold">AI Health Assistant</h3>
            <p className="text-sm text-purple-100">Always here to help</p>
          </div>
          <Sparkles className="w-5 h-5 ml-auto animate-pulse" />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {chatbotMessages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div
                className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                  isUser ? 'bg-blue-600' : 'bg-purple-600'
                }`}
              >
                {isUser ? (
                  <User className="w-5 h-5 text-white" />
                ) : (
                  <Bot className="w-5 h-5 text-white" />
                )}
              </div>
              <div className={`flex-1 ${isUser ? 'text-right' : 'text-left'}`}>
                <div
                  className={`inline-block max-w-[85%] rounded-2xl px-4 py-3 ${
                    isUser
                      ? 'bg-blue-600 text-white rounded-tr-sm'
                      : 'bg-white text-gray-900 shadow-sm border border-purple-100 rounded-tl-sm'
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">
                    {msg.content}
                  </p>
                </div>
                <div
                  className={`text-xs text-gray-500 mt-1 px-1 ${
                    isUser ? 'text-right' : 'text-left'
                  }`}
                >
                  {formatTime(msg.created_at)}
                </div>
              </div>
            </div>
          );
        })}

        {isTyping && (
          <div className="flex gap-3">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div className="bg-white rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm border border-purple-100">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {chatbotMessages.length <= 1 && (
        <div className="px-6 pb-4">
          <div className="grid grid-cols-2 gap-2">
            {quickActions.map((action) => (
              <button
                key={action}
                onClick={() => handleQuickAction(action)}
                className="px-4 py-2 bg-white border border-purple-200 text-purple-700 rounded-lg hover:bg-purple-50 transition-colors text-sm font-medium"
              >
                {action}
              </button>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={handleSend} className="border-t border-purple-200 bg-white p-4 rounded-b-lg">
        <div className="flex items-end gap-2">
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
              placeholder="Ask me anything about your health..."
              rows={1}
              className="w-full px-4 py-3 border border-purple-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none bg-purple-50/50"
            />
          </div>
          <button
            type="submit"
            disabled={!message.trim()}
            className="p-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:from-purple-700 hover:to-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl transform hover:scale-105"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
        <p className="text-xs text-gray-500 mt-2 text-center">
          AI-powered responses. Always consult a healthcare professional for medical advice.
        </p>
      </form>
    </div>
  );
}
