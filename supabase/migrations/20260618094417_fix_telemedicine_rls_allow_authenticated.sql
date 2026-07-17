
-- Drop all overly-strict verification-required policies
DROP POLICY IF EXISTS "Verified users can view their telemedicine sessions" ON telemedicine_sessions;
DROP POLICY IF EXISTS "Verified users can create telemedicine sessions" ON telemedicine_sessions;
DROP POLICY IF EXISTS "Verified users can update their telemedicine sessions" ON telemedicine_sessions;
DROP POLICY IF EXISTS "Verified users can delete their telemedicine sessions" ON telemedicine_sessions;

DROP POLICY IF EXISTS "Verified users can view messages in their sessions" ON telemedicine_messages;
DROP POLICY IF EXISTS "Verified users can send messages in their sessions" ON telemedicine_messages;

DROP POLICY IF EXISTS "Verified users can view recordings of their sessions" ON telemedicine_recordings;
DROP POLICY IF EXISTS "Verified users can create recordings of their sessions" ON telemedicine_recordings;

DROP POLICY IF EXISTS "Verified users can view transcripts of their sessions" ON telemedicine_transcripts;
DROP POLICY IF EXISTS "Verified users can create transcripts for their sessions" ON telemedicine_transcripts;
DROP POLICY IF EXISTS "Verified users can update transcripts for their sessions" ON telemedicine_transcripts;

DROP POLICY IF EXISTS "Verified users can view their chatbot conversations" ON ai_chatbot_conversations;
DROP POLICY IF EXISTS "Verified users can create their chatbot conversations" ON ai_chatbot_conversations;
DROP POLICY IF EXISTS "Verified users can update their chatbot conversations" ON ai_chatbot_conversations;

DROP POLICY IF EXISTS "Verified users can view messages in their chatbot conversations" ON ai_chatbot_messages;
DROP POLICY IF EXISTS "Verified users can create messages in their chatbot conversations" ON ai_chatbot_messages;
DROP POLICY IF EXISTS "Verified users can create messages in their chatbot conversatio" ON ai_chatbot_messages;

-- telemedicine_sessions: accessible by any authenticated user who is patient or provider
CREATE POLICY "Users can view their telemedicine sessions"
  ON telemedicine_sessions FOR SELECT
  TO authenticated
  USING (auth.uid() = patient_id OR auth.uid() = provider_id);

CREATE POLICY "Users can create telemedicine sessions"
  ON telemedicine_sessions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = patient_id OR auth.uid() = provider_id);

CREATE POLICY "Users can update their telemedicine sessions"
  ON telemedicine_sessions FOR UPDATE
  TO authenticated
  USING (auth.uid() = patient_id OR auth.uid() = provider_id)
  WITH CHECK (auth.uid() = patient_id OR auth.uid() = provider_id);

CREATE POLICY "Users can delete their telemedicine sessions"
  ON telemedicine_sessions FOR DELETE
  TO authenticated
  USING (auth.uid() = patient_id OR auth.uid() = provider_id);

-- telemedicine_messages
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

-- telemedicine_recordings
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

-- telemedicine_transcripts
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

-- ai_chatbot_conversations
CREATE POLICY "Users can view their chatbot conversations"
  ON ai_chatbot_conversations FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their chatbot conversations"
  ON ai_chatbot_conversations FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their chatbot conversations"
  ON ai_chatbot_conversations FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ai_chatbot_messages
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
