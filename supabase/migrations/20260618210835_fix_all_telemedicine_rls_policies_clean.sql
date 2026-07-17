
-- Drop every possible variant of telemedicine_sessions policies (all names used across migrations)
DROP POLICY IF EXISTS "Users can view their own telemedicine sessions" ON telemedicine_sessions;
DROP POLICY IF EXISTS "Users can view their telemedicine sessions" ON telemedicine_sessions;
DROP POLICY IF EXISTS "Users can create telemedicine sessions" ON telemedicine_sessions;
DROP POLICY IF EXISTS "Users can update their own telemedicine sessions" ON telemedicine_sessions;
DROP POLICY IF EXISTS "Users can update their telemedicine sessions" ON telemedicine_sessions;
DROP POLICY IF EXISTS "Users can delete their own telemedicine sessions" ON telemedicine_sessions;
DROP POLICY IF EXISTS "Users can delete their telemedicine sessions" ON telemedicine_sessions;
DROP POLICY IF EXISTS "Verified users can view their telemedicine sessions" ON telemedicine_sessions;
DROP POLICY IF EXISTS "Verified users can create telemedicine sessions" ON telemedicine_sessions;
DROP POLICY IF EXISTS "Verified users can update their telemedicine sessions" ON telemedicine_sessions;
DROP POLICY IF EXISTS "Verified users can delete their telemedicine sessions" ON telemedicine_sessions;
DROP POLICY IF EXISTS "participants_view_sessions" ON telemedicine_sessions;

-- Drop every possible variant of telemedicine_messages policies
DROP POLICY IF EXISTS "Users can view messages in their sessions" ON telemedicine_messages;
DROP POLICY IF EXISTS "Users can send messages in their sessions" ON telemedicine_messages;
DROP POLICY IF EXISTS "Verified users can view messages in their sessions" ON telemedicine_messages;
DROP POLICY IF EXISTS "Verified users can send messages in their sessions" ON telemedicine_messages;

-- Drop every possible variant of telemedicine_transcripts policies
DROP POLICY IF EXISTS "Users can view transcripts of their sessions" ON telemedicine_transcripts;
DROP POLICY IF EXISTS "Users can create transcripts for their sessions" ON telemedicine_transcripts;
DROP POLICY IF EXISTS "Users can update transcripts for their sessions" ON telemedicine_transcripts;
DROP POLICY IF EXISTS "Verified users can view transcripts of their sessions" ON telemedicine_transcripts;
DROP POLICY IF EXISTS "Verified users can create transcripts for their sessions" ON telemedicine_transcripts;
DROP POLICY IF EXISTS "Verified users can update transcripts for their sessions" ON telemedicine_transcripts;

-- Drop every possible variant of telemedicine_recordings policies
DROP POLICY IF EXISTS "Users can view recordings of their sessions" ON telemedicine_recordings;
DROP POLICY IF EXISTS "Users can create recordings of their sessions" ON telemedicine_recordings;
DROP POLICY IF EXISTS "Verified users can view recordings of their sessions" ON telemedicine_recordings;
DROP POLICY IF EXISTS "Verified users can create recordings of their sessions" ON telemedicine_recordings;

-- Drop every possible variant of ai_chatbot_conversations policies
DROP POLICY IF EXISTS "Users can view their chatbot conversations" ON ai_chatbot_conversations;
DROP POLICY IF EXISTS "Users can create their chatbot conversations" ON ai_chatbot_conversations;
DROP POLICY IF EXISTS "Users can update their chatbot conversations" ON ai_chatbot_conversations;
DROP POLICY IF EXISTS "Users can view their own chatbot conversations" ON ai_chatbot_conversations;
DROP POLICY IF EXISTS "Users can create their own chatbot conversations" ON ai_chatbot_conversations;
DROP POLICY IF EXISTS "Users can update their own chatbot conversations" ON ai_chatbot_conversations;
DROP POLICY IF EXISTS "Verified users can view their chatbot conversations" ON ai_chatbot_conversations;
DROP POLICY IF EXISTS "Verified users can create their chatbot conversations" ON ai_chatbot_conversations;
DROP POLICY IF EXISTS "Verified users can update their chatbot conversations" ON ai_chatbot_conversations;

-- Drop every possible variant of ai_chatbot_messages policies
DROP POLICY IF EXISTS "Users can view messages in their chatbot conversations" ON ai_chatbot_messages;
DROP POLICY IF EXISTS "Users can create messages in their chatbot conversations" ON ai_chatbot_messages;
DROP POLICY IF EXISTS "Users can create messages in their chatbot conversatio" ON ai_chatbot_messages;
DROP POLICY IF EXISTS "Verified users can view messages in their chatbot conversations" ON ai_chatbot_messages;
DROP POLICY IF EXISTS "Verified users can create messages in their chatbot conversations" ON ai_chatbot_messages;

-- ============================================================
-- TELEMEDICINE SESSIONS: clean policies for any authenticated user
-- ============================================================
CREATE POLICY "ts_select_own"
  ON telemedicine_sessions FOR SELECT TO authenticated
  USING (auth.uid() = patient_id OR auth.uid() = provider_id);

CREATE POLICY "ts_insert_own"
  ON telemedicine_sessions FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = patient_id OR auth.uid() = provider_id);

CREATE POLICY "ts_update_own"
  ON telemedicine_sessions FOR UPDATE TO authenticated
  USING (auth.uid() = patient_id OR auth.uid() = provider_id)
  WITH CHECK (auth.uid() = patient_id OR auth.uid() = provider_id);

CREATE POLICY "ts_delete_own"
  ON telemedicine_sessions FOR DELETE TO authenticated
  USING (auth.uid() = patient_id OR auth.uid() = provider_id);

-- Participants can view sessions they've been added to
CREATE POLICY "ts_select_participant"
  ON telemedicine_sessions FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM telemedicine_session_participants tsp
      WHERE tsp.session_id = telemedicine_sessions.id
        AND tsp.user_id = auth.uid()
    )
  );

-- ============================================================
-- TELEMEDICINE MESSAGES
-- ============================================================
CREATE POLICY "tm_select_own"
  ON telemedicine_messages FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM telemedicine_sessions ts
      WHERE ts.id = session_id
        AND (ts.patient_id = auth.uid() OR ts.provider_id = auth.uid())
    )
  );

CREATE POLICY "tm_insert_own"
  ON telemedicine_messages FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
      SELECT 1 FROM telemedicine_sessions ts
      WHERE ts.id = session_id
        AND (ts.patient_id = auth.uid() OR ts.provider_id = auth.uid())
    )
  );

-- ============================================================
-- TELEMEDICINE RECORDINGS
-- ============================================================
CREATE POLICY "tr_select_own"
  ON telemedicine_recordings FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM telemedicine_sessions ts
      WHERE ts.id = session_id
        AND (ts.patient_id = auth.uid() OR ts.provider_id = auth.uid())
    )
  );

CREATE POLICY "tr_insert_own"
  ON telemedicine_recordings FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM telemedicine_sessions ts
      WHERE ts.id = session_id
        AND (ts.patient_id = auth.uid() OR ts.provider_id = auth.uid())
    )
  );

-- ============================================================
-- TELEMEDICINE TRANSCRIPTS
-- ============================================================
CREATE POLICY "tt_select_own"
  ON telemedicine_transcripts FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM telemedicine_sessions ts
      WHERE ts.id = session_id
        AND (ts.patient_id = auth.uid() OR ts.provider_id = auth.uid())
    )
  );

CREATE POLICY "tt_insert_own"
  ON telemedicine_transcripts FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM telemedicine_sessions ts
      WHERE ts.id = session_id
        AND (ts.patient_id = auth.uid() OR ts.provider_id = auth.uid())
    )
  );

CREATE POLICY "tt_update_own"
  ON telemedicine_transcripts FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM telemedicine_sessions ts
      WHERE ts.id = session_id
        AND (ts.patient_id = auth.uid() OR ts.provider_id = auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM telemedicine_sessions ts
      WHERE ts.id = session_id
        AND (ts.patient_id = auth.uid() OR ts.provider_id = auth.uid())
    )
  );

-- ============================================================
-- AI CHATBOT CONVERSATIONS
-- ============================================================
CREATE POLICY "acc_select_own"
  ON ai_chatbot_conversations FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "acc_insert_own"
  ON ai_chatbot_conversations FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "acc_update_own"
  ON ai_chatbot_conversations FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- AI CHATBOT MESSAGES
-- ============================================================
CREATE POLICY "acm_select_own"
  ON ai_chatbot_messages FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM ai_chatbot_conversations acc
      WHERE acc.id = conversation_id AND acc.user_id = auth.uid()
    )
  );

CREATE POLICY "acm_insert_own"
  ON ai_chatbot_messages FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM ai_chatbot_conversations acc
      WHERE acc.id = conversation_id AND acc.user_id = auth.uid()
    )
  );
