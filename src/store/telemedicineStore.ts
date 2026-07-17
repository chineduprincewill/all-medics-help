import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { toast } from 'sonner';

export interface TelemedicineSession {
  id: string;
  session_type: 'video' | 'audio' | 'chat';
  patient_id: string;
  provider_id: string;
  status: 'scheduled' | 'active' | 'completed' | 'cancelled';
  scheduled_at?: string;
  started_at?: string;
  ended_at?: string;
  room_id?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  recording_active?: boolean;
  recording_started_by?: string | null;
  recording_started_at?: string | null;
  recording_stopped_at?: string | null;
}

export interface SessionParticipant {
  id: string;
  session_id: string;
  user_id: string;
  full_name?: string;
  added_by?: string;
  role: 'provider' | 'observer';
  status: 'invited' | 'active' | 'left';
  joined_at?: string;
  created_at: string;
}

interface TelemedicineMessage {
  id: string;
  session_id: string;
  sender_id: string;
  message_type: 'text' | 'image' | 'file' | 'system';
  content: string;
  file_url?: string;
  is_ai_response: boolean;
  created_at: string;
}

interface ChatbotConversation {
  id: string;
  user_id: string;
  conversation_context: Record<string, unknown>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface ChatbotMessage {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

interface TranscriptNote {
  id: string;
  session_id: string;
  transcript_text?: string;
  ai_summary?: string;
  ai_notes?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface SessionNotes {
  transcript: string;
  summary: string;
  aiNotes: Record<string, unknown>;
}

interface TelemedicineStore {
  sessions: TelemedicineSession[];
  currentSession: TelemedicineSession | null;
  participants: SessionParticipant[];
  messages: TelemedicineMessage[];
  sessionNotes: SessionNotes | null;
  chatbotConversations: ChatbotConversation[];
  currentChatbotConversation: ChatbotConversation | null;
  chatbotMessages: ChatbotMessage[];
  transcriptNotes: TranscriptNote[];
  isRecording: boolean;
  isMuted: boolean;
  isVideoOff: boolean;

  fetchSessions: () => Promise<void>;
  fetchSessionMessages: (sessionId: string) => Promise<void>;
  createSession: (session: Partial<TelemedicineSession>) => Promise<TelemedicineSession | null>;
  updateSession: (sessionId: string, updates: Partial<TelemedicineSession>) => Promise<void>;
  sendMessage: (sessionId: string, content: string, messageType?: string) => Promise<void>;
  setCurrentSession: (session: TelemedicineSession | null) => void;

  fetchParticipants: (sessionId: string) => Promise<void>;
  addParticipant: (sessionId: string, userId: string, fullName: string) => Promise<SessionParticipant | null>;
  joinAsParticipant: (sessionId: string) => Promise<void>;
  removeParticipant: (participantId: string) => Promise<void>;

  setSessionNotes: (notes: SessionNotes | null) => void;

  fetchChatbotConversations: () => Promise<void>;
  fetchChatbotMessages: (conversationId: string) => Promise<void>;
  createChatbotConversation: () => Promise<ChatbotConversation | null>;
  sendChatbotMessage: (conversationId: string, content: string) => Promise<void>;
  setCurrentChatbotConversation: (conversation: ChatbotConversation | null) => void;

  saveTranscriptNote: (sessionId: string, transcriptText: string, aiSummary: string, aiNotes: Record<string, unknown>) => Promise<void>;
  fetchTranscriptNotes: (sessionId: string) => Promise<void>;

  toggleRecording: () => void;
  setRecordingState: (active: boolean) => void;
  toggleMute: () => void;
  toggleVideo: () => void;
}

export const useTelemedicineStore = create<TelemedicineStore>((set, get) => ({
  sessions: [],
  currentSession: null,
  participants: [],
  messages: [],
  sessionNotes: null,
  chatbotConversations: [],
  currentChatbotConversation: null,
  chatbotMessages: [],
  transcriptNotes: [],
  isRecording: false,
  isMuted: false,
  isVideoOff: false,

  fetchSessions: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: ownSessions } = await supabase
      .from('telemedicine_sessions')
      .select('*')
      .or(`patient_id.eq.${user.id},provider_id.eq.${user.id}`)
      .order('created_at', { ascending: false });

    const { data: participantData } = await supabase
      .from('telemedicine_session_participants')
      .select('session_id')
      .eq('user_id', user.id)
      .neq('status', 'left');

    let allSessions = ownSessions || [];

    if (participantData && participantData.length > 0) {
      const ownIds = new Set(allSessions.map(s => s.id));
      const extraIds = participantData.map(p => p.session_id).filter(id => !ownIds.has(id));
      if (extraIds.length > 0) {
        const { data: extraSessions } = await supabase
          .from('telemedicine_sessions')
          .select('*')
          .in('id', extraIds)
          .order('created_at', { ascending: false });
        if (extraSessions) allSessions = [...allSessions, ...extraSessions];
      }
    }

    set({
      sessions: allSessions.sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      ),
    });
  },

  fetchSessionMessages: async (sessionId) => {
    const { data, error } = await supabase
      .from('telemedicine_messages')
      .select('*')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true });
    if (!error && data) set({ messages: data });
  },

  createSession: async (session) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const roomId = `room_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const { data, error } = await supabase
      .from('telemedicine_sessions')
      .insert({
        session_type: session.session_type,
        provider_id: session.provider_id,
        patient_id: session.patient_id ?? user.id,
        status: session.status ?? 'scheduled',
        scheduled_at: session.scheduled_at,
        notes: session.notes,
        room_id: roomId,
      })
      .select()
      .single();

    if (error) { console.error('createSession error:', error); throw new Error(error.message || 'Database error creating session'); }
    if (data) {
      set((state) => ({ sessions: [data, ...state.sessions] }));
      return data;
    }
    return null;
  },

  updateSession: async (sessionId, updates) => {
    const { error } = await supabase
      .from('telemedicine_sessions')
      .update(updates)
      .eq('id', sessionId);

    if (!error) {
      set((state) => ({
        sessions: state.sessions.map((s) => s.id === sessionId ? { ...s, ...updates } : s),
        currentSession: state.currentSession?.id === sessionId
          ? { ...state.currentSession, ...updates }
          : state.currentSession,
      }));
    }
  },

  sendMessage: async (sessionId, content, messageType = 'text') => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data, error } = await supabase
      .from('telemedicine_messages')
      .insert({ session_id: sessionId, sender_id: user.id, message_type: messageType, content, is_ai_response: false })
      .select()
      .single();
    if (!error && data) set((state) => ({ messages: [...state.messages, data] }));
  },

  setCurrentSession: (session) => {
    set({ currentSession: session, messages: [], participants: [], sessionNotes: null, isMuted: false, isVideoOff: false });
    if (session) {
      get().fetchSessionMessages(session.id);
      get().fetchParticipants(session.id);
    }
  },

  fetchParticipants: async (sessionId) => {
    const { data, error } = await supabase
      .from('telemedicine_session_participants')
      .select('*')
      .eq('session_id', sessionId)
      .neq('status', 'left')
      .order('created_at', { ascending: true });
    if (!error && data) set({ participants: data });
  },

  addParticipant: async (sessionId, userId, fullName) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    const { data, error } = await supabase
      .from('telemedicine_session_participants')
      .insert({ session_id: sessionId, user_id: userId, full_name: fullName, added_by: user.id, role: 'provider' })
      .select()
      .single();
    if (error) { console.error('addParticipant error:', error); return null; }
    if (data) {
      set((state) => ({ participants: [...state.participants, data] }));
      return data;
    }
    return null;
  },

  joinAsParticipant: async (sessionId) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const session = get().currentSession;
    const role = session?.provider_id === user.id ? 'provider' : 'patient';
    await supabase
      .from('telemedicine_session_participants')
      .upsert(
        {
          session_id: sessionId,
          user_id: user.id,
          role,
          status: 'active',
          joined_at: new Date().toISOString(),
        },
        { onConflict: 'session_id,user_id', ignoreDuplicates: false }
      );
    get().fetchParticipants(sessionId);
  },

  removeParticipant: async (participantId) => {
    await supabase.from('telemedicine_session_participants').delete().eq('id', participantId);
    set((state) => ({ participants: state.participants.filter(p => p.id !== participantId) }));
  },

  setSessionNotes: (notes) => set({ sessionNotes: notes }),

  fetchChatbotConversations: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data, error } = await supabase
      .from('ai_chatbot_conversations')
      .select('*')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false });
    if (!error && data) set({ chatbotConversations: data });
  },

  fetchChatbotMessages: async (conversationId) => {
    const { data, error } = await supabase
      .from('ai_chatbot_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });
    if (!error && data) set({ chatbotMessages: data });
  },

  createChatbotConversation: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    const { data, error } = await supabase
      .from('ai_chatbot_conversations')
      .insert({ user_id: user.id, is_active: true })
      .select()
      .single();
    if (!error && data) {
      set((state) => ({ chatbotConversations: [data, ...state.chatbotConversations] }));
      return data;
    }
    return null;
  },

  sendChatbotMessage: async (conversationId, content) => {
    const { data: userMessage, error: userError } = await supabase
      .from('ai_chatbot_messages')
      .insert({ conversation_id: conversationId, role: 'user', content })
      .select()
      .single();
    if (!userError && userMessage) {
      set((state) => ({ chatbotMessages: [...state.chatbotMessages, userMessage] }));
      const aiResponse = `I'm here to help you with your health concerns. Based on your message, I recommend using our self-diagnosis tool for a more accurate assessment. How can I assist you further?`;
      const { data: assistantMessage } = await supabase
        .from('ai_chatbot_messages')
        .insert({ conversation_id: conversationId, role: 'assistant', content: aiResponse })
        .select()
        .single();
      if (assistantMessage) set((state) => ({ chatbotMessages: [...state.chatbotMessages, assistantMessage] }));
    }
  },

  setCurrentChatbotConversation: (conversation) => {
    set({ currentChatbotConversation: conversation, chatbotMessages: [] });
    if (conversation) get().fetchChatbotMessages(conversation.id);
  },

  saveTranscriptNote: async (sessionId, transcriptText, aiSummary, aiNotes) => {
    const { data, error } = await supabase
      .from('telemedicine_transcripts')
      .insert({ session_id: sessionId, transcript_text: transcriptText, ai_summary: aiSummary, ai_notes: aiNotes })
      .select()
      .single();
    if (!error && data) {
      set((state) => ({ transcriptNotes: [...state.transcriptNotes, data] }));

      // Security-definer RPC saves a health note for both provider and patient
      // regardless of which role calls this function
      await supabase.rpc('save_session_health_notes', {
        p_session_id: sessionId,
        p_title:      `Telemedicine Session — ${new Date().toLocaleDateString()}`,
        p_content:    aiSummary,
        p_category:   'consultation',
      });
    }
  },

  fetchTranscriptNotes: async (sessionId) => {
    const { data, error } = await supabase
      .from('telemedicine_transcripts')
      .select('*')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: false });
    if (!error && data) set({ transcriptNotes: data });
  },

  // telemedicine_sessions.recording_active is the single source of truth.
  // This method writes to DB so all participants receive the change via postgres_changes.
  // Only the session provider is allowed to toggle recording.
  // Optimistic update is applied immediately and rolled back if the DB write fails.
  toggleRecording: () => {
    const { isRecording, currentSession } = get();
    if (!currentSession?.id) return;

    const newValue   = !isRecording;
    const sessionId  = currentSession.id;
    const prevValue  = isRecording;

    set({ isRecording: newValue }); // optimistic

    supabase.auth.getUser().then(({ data }) => {
      const userId = data.user?.id;

      // Provider-only permission gate
      if (userId !== currentSession.provider_id) {
        set({ isRecording: prevValue }); // rollback
        toast.error('Only the provider can start or stop recording');
        return;
      }

      const now = new Date().toISOString();
      supabase
        .from('telemedicine_sessions')
        .update({
          recording_active:     newValue,
          recording_started_by: newValue ? userId : null,
          recording_started_at: newValue ? now    : null,
          recording_stopped_at: newValue ? null   : now,
        })
        .eq('id', sessionId)
        .then(({ error }) => {
          if (error) {
            set({ isRecording: prevValue }); // rollback on DB failure
            toast.error('Failed to update recording state');
            console.error('[Recording] DB update error:', error);
          }
        });
    });
  },

  // Called by VideoCallRoom / AudioCallRoom / AINoteTaker when they receive a DB
  // recording_active change via postgres_changes so the store stays in sync.
  setRecordingState: (active: boolean) => set({ isRecording: active }),

  toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),
  toggleVideo: () => set((state) => ({ isVideoOff: !state.isVideoOff })),
}));
