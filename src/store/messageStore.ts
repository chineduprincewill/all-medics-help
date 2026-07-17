import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { supabase } from '../lib/supabase';
import { useNotificationStore } from './notificationStore';

export interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  read: boolean;
  created_at: string;
}

interface Conversation {
  id: string;
  participant_id: string;
  participant_name: string;
  last_message?: Message;
  unread_count: number;
}

interface MessageState {
  conversations: Conversation[];
  messages: Record<string, Message[]>;
  activeConversation: string | null;
  loadConversations: () => Promise<void>;
  loadMessages: (conversationId: string) => Promise<void>;
  sendMessage: (receiverId: string, content: string) => Promise<void>;
  markAsRead: (conversationId: string) => Promise<void>;
  setActiveConversation: (conversationId: string | null) => void;
}

export const useMessageStore = create<MessageState>()((set, get) => ({
  conversations: [],
  messages: {},
  activeConversation: null,

  loadConversations: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: conversations, error } = await supabase
      .from('conversations')
      .select(`
        id,
        participant:profiles!participant_id (
          id,
          full_name
        ),
        last_message:messages (
          id,
          content,
          created_at,
          sender_id
        ),
        unread_count:messages (
          count
        )
      `)
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false });

    if (error) {
      console.error('Error loading conversations:', error);
      return;
    }

    set({
      conversations: conversations.map(conv => ({
        id: conv.id,
        participant_id: conv.participant.id,
        participant_name: conv.participant.full_name,
        last_message: conv.last_message[0],
        unread_count: conv.unread_count[0]?.count || 0
      }))
    });
  },

  loadMessages: async (conversationId: string) => {
    const { data: messages, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error loading messages:', error);
      return;
    }

    set(state => ({
      messages: {
        ...state.messages,
        [conversationId]: messages
      }
    }));
  },

  sendMessage: async (receiverId: string, content: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Find or create conversation
    let conversationId = get().conversations.find(
      c => c.participant_id === receiverId
    )?.id;

    if (!conversationId) {
      const { data: newConv, error: convError } = await supabase
        .from('conversations')
        .insert([
          { user_id: user.id, participant_id: receiverId }
        ])
        .select('id')
        .single();

      if (convError) {
        console.error('Error creating conversation:', convError);
        return;
      }

      conversationId = newConv.id;
    }

    // Send message
    const { error: msgError } = await supabase
      .from('messages')
      .insert([
        {
          conversation_id: conversationId,
          sender_id: user.id,
          receiver_id: receiverId,
          content
        }
      ]);

    if (msgError) {
      console.error('Error sending message:', msgError);
      return;
    }

    // Create notification for receiver
    const addNotification = useNotificationStore.getState().addNotification;
    addNotification({
      title: 'New Message',
      message: content,
      type: 'message'
    });

    // Reload conversations to update last message
    await get().loadConversations();
  },

  markAsRead: async (conversationId: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase
      .from('messages')
      .update({ read: true })
      .eq('conversation_id', conversationId)
      .eq('receiver_id', user.id)
      .eq('read', false);

    if (error) {
      console.error('Error marking messages as read:', error);
      return;
    }

    await get().loadConversations();
  },

  setActiveConversation: (conversationId: string | null) => {
    set({ activeConversation: conversationId });
    if (conversationId) {
      get().markAsRead(conversationId);
    }
  }
}));