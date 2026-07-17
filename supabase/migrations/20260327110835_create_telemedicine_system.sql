/*
  # Create Telemedicine System

  1. New Tables
    - `telemedicine_sessions`
      - `id` (uuid, primary key)
      - `session_type` (text: video, audio, chat)
      - `patient_id` (uuid, references profiles)
      - `provider_id` (uuid, references profiles)
      - `status` (text: scheduled, active, completed, cancelled)
      - `scheduled_at` (timestamptz)
      - `started_at` (timestamptz)
      - `ended_at` (timestamptz)
      - `room_id` (text, unique)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `telemedicine_messages`
      - `id` (uuid, primary key)
      - `session_id` (uuid, references telemedicine_sessions)
      - `sender_id` (uuid, references profiles)
      - `message_type` (text: text, image, file, system)
      - `content` (text)
      - `file_url` (text)
      - `is_ai_response` (boolean)
      - `created_at` (timestamptz)

    - `telemedicine_recordings`
      - `id` (uuid, primary key)
      - `session_id` (uuid, references telemedicine_sessions)
      - `recording_type` (text: video, audio, screen)
      - `file_url` (text)
      - `duration_seconds` (integer)
      - `created_at` (timestamptz)

    - `telemedicine_transcripts`
      - `id` (uuid, primary key)
      - `session_id` (uuid, references telemedicine_sessions)
      - `transcript_text` (text)
      - `ai_summary` (text)
      - `ai_notes` (jsonb)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `ai_chatbot_conversations`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references profiles)
      - `conversation_context` (jsonb)
      - `is_active` (boolean)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `ai_chatbot_messages`
      - `id` (uuid, primary key)
      - `conversation_id` (uuid, references ai_chatbot_conversations)
      - `role` (text: user, assistant, system)
      - `content` (text)
      - `metadata` (jsonb)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for users to access their own sessions and messages
    - Add policies for providers to access sessions they're part of
*/

-- Telemedicine Sessions
CREATE TABLE IF NOT EXISTS telemedicine_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_type text NOT NULL CHECK (session_type IN ('video', 'audio', 'chat')),
  patient_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  provider_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'active', 'completed', 'cancelled')),
  scheduled_at timestamptz,
  started_at timestamptz,
  ended_at timestamptz,
  room_id text UNIQUE,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE telemedicine_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own telemedicine sessions"
  ON telemedicine_sessions FOR SELECT
  TO authenticated
  USING (auth.uid() = patient_id OR auth.uid() = provider_id);

CREATE POLICY "Users can create telemedicine sessions"
  ON telemedicine_sessions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = patient_id OR auth.uid() = provider_id);

CREATE POLICY "Users can update their own telemedicine sessions"
  ON telemedicine_sessions FOR UPDATE
  TO authenticated
  USING (auth.uid() = patient_id OR auth.uid() = provider_id)
  WITH CHECK (auth.uid() = patient_id OR auth.uid() = provider_id);

CREATE POLICY "Users can delete their own telemedicine sessions"
  ON telemedicine_sessions FOR DELETE
  TO authenticated
  USING (auth.uid() = patient_id OR auth.uid() = provider_id);

-- Telemedicine Messages
CREATE TABLE IF NOT EXISTS telemedicine_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES telemedicine_sessions(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  message_type text NOT NULL DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'file', 'system')),
  content text NOT NULL,
  file_url text,
  is_ai_response boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE telemedicine_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view messages in their sessions"
  ON telemedicine_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM telemedicine_sessions
      WHERE telemedicine_sessions.id = session_id
      AND (telemedicine_sessions.patient_id = auth.uid() OR telemedicine_sessions.provider_id = auth.uid())
    )
  );

CREATE POLICY "Users can send messages in their sessions"
  ON telemedicine_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
      SELECT 1 FROM telemedicine_sessions
      WHERE telemedicine_sessions.id = session_id
      AND (telemedicine_sessions.patient_id = auth.uid() OR telemedicine_sessions.provider_id = auth.uid())
    )
  );

-- Telemedicine Recordings
CREATE TABLE IF NOT EXISTS telemedicine_recordings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES telemedicine_sessions(id) ON DELETE CASCADE,
  recording_type text NOT NULL CHECK (recording_type IN ('video', 'audio', 'screen')),
  file_url text NOT NULL,
  duration_seconds integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE telemedicine_recordings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view recordings of their sessions"
  ON telemedicine_recordings FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM telemedicine_sessions
      WHERE telemedicine_sessions.id = session_id
      AND (telemedicine_sessions.patient_id = auth.uid() OR telemedicine_sessions.provider_id = auth.uid())
    )
  );

CREATE POLICY "Users can create recordings of their sessions"
  ON telemedicine_recordings FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM telemedicine_sessions
      WHERE telemedicine_sessions.id = session_id
      AND (telemedicine_sessions.patient_id = auth.uid() OR telemedicine_sessions.provider_id = auth.uid())
    )
  );

-- Telemedicine Transcripts
CREATE TABLE IF NOT EXISTS telemedicine_transcripts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES telemedicine_sessions(id) ON DELETE CASCADE,
  transcript_text text,
  ai_summary text,
  ai_notes jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE telemedicine_transcripts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view transcripts of their sessions"
  ON telemedicine_transcripts FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM telemedicine_sessions
      WHERE telemedicine_sessions.id = session_id
      AND (telemedicine_sessions.patient_id = auth.uid() OR telemedicine_sessions.provider_id = auth.uid())
    )
  );

CREATE POLICY "Users can create transcripts for their sessions"
  ON telemedicine_transcripts FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM telemedicine_sessions
      WHERE telemedicine_sessions.id = session_id
      AND (telemedicine_sessions.patient_id = auth.uid() OR telemedicine_sessions.provider_id = auth.uid())
    )
  );

CREATE POLICY "Users can update transcripts for their sessions"
  ON telemedicine_transcripts FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM telemedicine_sessions
      WHERE telemedicine_sessions.id = session_id
      AND (telemedicine_sessions.patient_id = auth.uid() OR telemedicine_sessions.provider_id = auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM telemedicine_sessions
      WHERE telemedicine_sessions.id = session_id
      AND (telemedicine_sessions.patient_id = auth.uid() OR telemedicine_sessions.provider_id = auth.uid())
    )
  );

-- AI Chatbot Conversations
CREATE TABLE IF NOT EXISTS ai_chatbot_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  conversation_context jsonb DEFAULT '{}',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE ai_chatbot_conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own chatbot conversations"
  ON ai_chatbot_conversations FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own chatbot conversations"
  ON ai_chatbot_conversations FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own chatbot conversations"
  ON ai_chatbot_conversations FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- AI Chatbot Messages
CREATE TABLE IF NOT EXISTS ai_chatbot_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES ai_chatbot_conversations(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content text NOT NULL,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE ai_chatbot_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view messages in their chatbot conversations"
  ON ai_chatbot_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM ai_chatbot_conversations
      WHERE ai_chatbot_conversations.id = conversation_id
      AND ai_chatbot_conversations.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create messages in their chatbot conversations"
  ON ai_chatbot_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM ai_chatbot_conversations
      WHERE ai_chatbot_conversations.id = conversation_id
      AND ai_chatbot_conversations.user_id = auth.uid()
    )
  );

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_telemedicine_sessions_patient ON telemedicine_sessions(patient_id);
CREATE INDEX IF NOT EXISTS idx_telemedicine_sessions_provider ON telemedicine_sessions(provider_id);
CREATE INDEX IF NOT EXISTS idx_telemedicine_sessions_status ON telemedicine_sessions(status);
CREATE INDEX IF NOT EXISTS idx_telemedicine_messages_session ON telemedicine_messages(session_id);
CREATE INDEX IF NOT EXISTS idx_telemedicine_transcripts_session ON telemedicine_transcripts(session_id);
CREATE INDEX IF NOT EXISTS idx_chatbot_conversations_user ON ai_chatbot_conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_chatbot_messages_conversation ON ai_chatbot_messages(conversation_id);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_telemedicine_sessions_updated_at
  BEFORE UPDATE ON telemedicine_sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_telemedicine_transcripts_updated_at
  BEFORE UPDATE ON telemedicine_transcripts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_chatbot_conversations_updated_at
  BEFORE UPDATE ON ai_chatbot_conversations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();