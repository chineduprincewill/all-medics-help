import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, Send, X } from 'lucide-react';
import { useMessageStore } from '../store/messageStore';
import { format } from 'date-fns';
import { useAuthStore } from '../store/authStore';

interface MessageCenterProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MessageCenter: React.FC<MessageCenterProps> = ({
  isOpen,
  onClose,
}) => {
  const { user } = useAuthStore();
  const {
    conversations,
    messages,
    activeConversation,
    loadConversations,
    loadMessages,
    sendMessage,
    setActiveConversation
  } = useMessageStore();
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      loadConversations();
    }
  }, [isOpen]);

  useEffect(() => {
    if (activeConversation) {
      loadMessages(activeConversation);
    }
  }, [activeConversation]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeConversation]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation || !newMessage.trim()) return;

    const conversation = conversations.find(c => c.id === activeConversation);
    if (!conversation) return;

    await sendMessage(conversation.participant_id, newMessage);
    setNewMessage('');
  };

  if (!isOpen) return null;

  const activeMessages = activeConversation ? messages[activeConversation] || [] : [];

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div className="absolute inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={onClose} />
      
      <div className="fixed inset-y-0 right-0 flex max-w-full">
        <div className="w-screen max-w-md">
          <div className="flex h-full flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between px-4 py-6 sm:px-6 border-b">
              <div className="flex items-center">
                <MessageSquare className="h-6 w-6 text-gray-900" />
                <h2 className="ml-3 text-lg font-medium text-gray-900">Messages</h2>
              </div>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-500"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="flex-1 flex">
              {/* Conversations List */}
              <div className="w-1/3 border-r overflow-y-auto">
                {conversations.map((conversation) => (
                  <button
                    key={conversation.id}
                    onClick={() => setActiveConversation(conversation.id)}
                    className={`w-full px-4 py-3 flex flex-col border-b ${
                      activeConversation === conversation.id
                        ? 'bg-green-50'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <span className="font-medium text-sm">
                      {conversation.participant_name}
                    </span>
                    {conversation.last_message && (
                      <span className="text-xs text-gray-500 truncate">
                        {conversation.last_message.content}
                      </span>
                    )}
                    {conversation.unread_count > 0 && (
                      <span className="absolute right-2 top-2 bg-green-500 text-white text-xs rounded-full px-2 py-1">
                        {conversation.unread_count}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* Messages */}
              <div className="flex-1 flex flex-col">
                {activeConversation ? (
                  <>
                    <div className="flex-1 overflow-y-auto p-4">
                      {activeMessages.map((message) => (
                        <div
                          key={message.id}
                          className={`mb-4 flex ${
                            message.sender_id === user?.id
                              ? 'justify-end'
                              : 'justify-start'
                          }`}
                        >
                          <div
                            className={`max-w-xs px-4 py-2 rounded-lg ${
                              message.sender_id === user?.id
                                ? 'bg-green-500 text-white'
                                : 'bg-gray-100 text-gray-900'
                            }`}
                          >
                            <p className="text-sm">{message.content}</p>
                            <p className="text-xs mt-1 opacity-75">
                              {format(new Date(message.created_at), 'HH:mm')}
                            </p>
                          </div>
                        </div>
                      ))}
                      <div ref={messagesEndRef} />
                    </div>

                    <form onSubmit={handleSendMessage} className="p-4 border-t">
                      <div className="flex space-x-2">
                        <input
                          type="text"
                          value={newMessage}
                          onChange={(e) => setNewMessage(e.target.value)}
                          placeholder="Type a message..."
                          className="flex-1 rounded-lg border-gray-300 focus:border-green-500 focus:ring-green-500"
                        />
                        <button
                          type="submit"
                          disabled={!newMessage.trim()}
                          className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50"
                        >
                          <Send className="h-5 w-5" />
                        </button>
                      </div>
                    </form>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-gray-500">
                    Select a conversation to start messaging
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};