/*
  # Update Telemedicine RLS Policies for Verified Users Only

  1. Changes
    - Drop existing RLS policies on telemedicine tables
    - Create new policies that check user verification status
    - Ensure only verified customers and healthcare providers can access telemedicine features

  2. Security
    - All telemedicine features restricted to verified users only
    - Policies check profiles.verification_status = 'verified'
    - Maintains existing ownership checks (patient_id or provider_id)
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view their own telemedicine sessions" ON telemedicine_sessions;
DROP POLICY IF EXISTS "Users can create telemedicine sessions" ON telemedicine_sessions;
DROP POLICY IF EXISTS "Users can update their own telemedicine sessions" ON telemedicine_sessions;
DROP POLICY IF EXISTS "Users can delete their own telemedicine sessions" ON telemedicine_sessions;

DROP POLICY IF EXISTS "Users can view messages in their sessions" ON telemedicine_messages;
DROP POLICY IF EXISTS "Users can send messages in their sessions" ON telemedicine_messages;

DROP POLICY IF EXISTS "Users can view recordings of their sessions" ON telemedicine_recordings;
DROP POLICY IF EXISTS "Users can create recordings of their sessions" ON telemedicine_recordings;

DROP POLICY IF EXISTS "Users can view transcripts of their sessions" ON telemedicine_transcripts;
DROP POLICY IF EXISTS "Users can create transcripts for their sessions" ON telemedicine_transcripts;
DROP POLICY IF EXISTS "Users can update transcripts for their sessions" ON telemedicine_transcripts;

DROP POLICY IF EXISTS "Users can view their own chatbot conversations" ON ai_chatbot_conversations;
DROP POLICY IF EXISTS "Users can create their own chatbot conversations" ON ai_chatbot_conversations;
DROP POLICY IF EXISTS "Users can update their own chatbot conversations" ON ai_chatbot_conversations;

DROP POLICY IF EXISTS "Users can view messages in their chatbot conversations" ON ai_chatbot_messages;
DROP POLICY IF EXISTS "Users can create messages in their chatbot conversations" ON ai_chatbot_messages;

-- Create new policies for telemedicine_sessions with verification check
CREATE POLICY "Verified users can view their telemedicine sessions"
  ON telemedicine_sessions FOR SELECT
  TO authenticated
  USING (
    (auth.uid() = patient_id OR auth.uid() = provider_id)
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.verification_status = 'verified'
    )
  );

CREATE POLICY "Verified users can create telemedicine sessions"
  ON telemedicine_sessions FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.uid() = patient_id OR auth.uid() = provider_id)
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.verification_status = 'verified'
    )
  );

CREATE POLICY "Verified users can update their telemedicine sessions"
  ON telemedicine_sessions FOR UPDATE
  TO authenticated
  USING (
    (auth.uid() = patient_id OR auth.uid() = provider_id)
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.verification_status = 'verified'
    )
  )
  WITH CHECK (
    (auth.uid() = patient_id OR auth.uid() = provider_id)
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.verification_status = 'verified'
    )
  );

CREATE POLICY "Verified users can delete their telemedicine sessions"
  ON telemedicine_sessions FOR DELETE
  TO authenticated
  USING (
    (auth.uid() = patient_id OR auth.uid() = provider_id)
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.verification_status = 'verified'
    )
  );

-- Create new policies for telemedicine_messages with verification check
CREATE POLICY "Verified users can view messages in their sessions"
  ON telemedicine_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM telemedicine_sessions
      WHERE telemedicine_sessions.id = session_id
      AND (telemedicine_sessions.patient_id = auth.uid() OR telemedicine_sessions.provider_id = auth.uid())
    )
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.verification_status = 'verified'
    )
  );

CREATE POLICY "Verified users can send messages in their sessions"
  ON telemedicine_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
      SELECT 1 FROM telemedicine_sessions
      WHERE telemedicine_sessions.id = session_id
      AND (telemedicine_sessions.patient_id = auth.uid() OR telemedicine_sessions.provider_id = auth.uid())
    )
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.verification_status = 'verified'
    )
  );

-- Create new policies for telemedicine_recordings with verification check
CREATE POLICY "Verified users can view recordings of their sessions"
  ON telemedicine_recordings FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM telemedicine_sessions
      WHERE telemedicine_sessions.id = session_id
      AND (telemedicine_sessions.patient_id = auth.uid() OR telemedicine_sessions.provider_id = auth.uid())
    )
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.verification_status = 'verified'
    )
  );

CREATE POLICY "Verified users can create recordings of their sessions"
  ON telemedicine_recordings FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM telemedicine_sessions
      WHERE telemedicine_sessions.id = session_id
      AND (telemedicine_sessions.patient_id = auth.uid() OR telemedicine_sessions.provider_id = auth.uid())
    )
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.verification_status = 'verified'
    )
  );

-- Create new policies for telemedicine_transcripts with verification check
CREATE POLICY "Verified users can view transcripts of their sessions"
  ON telemedicine_transcripts FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM telemedicine_sessions
      WHERE telemedicine_sessions.id = session_id
      AND (telemedicine_sessions.patient_id = auth.uid() OR telemedicine_sessions.provider_id = auth.uid())
    )
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.verification_status = 'verified'
    )
  );

CREATE POLICY "Verified users can create transcripts for their sessions"
  ON telemedicine_transcripts FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM telemedicine_sessions
      WHERE telemedicine_sessions.id = session_id
      AND (telemedicine_sessions.patient_id = auth.uid() OR telemedicine_sessions.provider_id = auth.uid())
    )
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.verification_status = 'verified'
    )
  );

CREATE POLICY "Verified users can update transcripts for their sessions"
  ON telemedicine_transcripts FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM telemedicine_sessions
      WHERE telemedicine_sessions.id = session_id
      AND (telemedicine_sessions.patient_id = auth.uid() OR telemedicine_sessions.provider_id = auth.uid())
    )
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.verification_status = 'verified'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM telemedicine_sessions
      WHERE telemedicine_sessions.id = session_id
      AND (telemedicine_sessions.patient_id = auth.uid() OR telemedicine_sessions.provider_id = auth.uid())
    )
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.verification_status = 'verified'
    )
  );

-- Create new policies for ai_chatbot_conversations with verification check
CREATE POLICY "Verified users can view their chatbot conversations"
  ON ai_chatbot_conversations FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.verification_status = 'verified'
    )
  );

CREATE POLICY "Verified users can create their chatbot conversations"
  ON ai_chatbot_conversations FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.verification_status = 'verified'
    )
  );

CREATE POLICY "Verified users can update their chatbot conversations"
  ON ai_chatbot_conversations FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.verification_status = 'verified'
    )
  )
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.verification_status = 'verified'
    )
  );

-- Create new policies for ai_chatbot_messages with verification check
CREATE POLICY "Verified users can view messages in their chatbot conversations"
  ON ai_chatbot_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM ai_chatbot_conversations
      WHERE ai_chatbot_conversations.id = conversation_id
      AND ai_chatbot_conversations.user_id = auth.uid()
    )
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.verification_status = 'verified'
    )
  );

CREATE POLICY "Verified users can create messages in their chatbot conversations"
  ON ai_chatbot_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM ai_chatbot_conversations
      WHERE ai_chatbot_conversations.id = conversation_id
      AND ai_chatbot_conversations.user_id = auth.uid()
    )
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.verification_status = 'verified'
    )
  );