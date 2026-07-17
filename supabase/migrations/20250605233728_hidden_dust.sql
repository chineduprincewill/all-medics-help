-- Drop existing policies
DROP POLICY IF EXISTS "profiles_base_access" ON public.profiles;
DROP POLICY IF EXISTS "profiles_appointment_access" ON public.profiles;
DROP POLICY IF EXISTS "profiles_self_update" ON public.profiles;
DROP POLICY IF EXISTS "profiles_self_insert" ON public.profiles;

-- Create safe get_user_role function that avoids recursion
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT COALESCE(
    current_setting('request.jwt.claims', true)::jsonb->>'role',
    'customer'
  )::text;
$$;

-- Fix profiles table policies
CREATE POLICY "profiles_select"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  id = auth.uid() OR                           -- Own profile
  role = 'healthcare' OR                       -- Public healthcare profiles
  get_user_role() = 'admin'                   -- Admin access
);

CREATE POLICY "profiles_self_modify"
ON public.profiles
FOR ALL
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- Fix appointments table policies
DROP POLICY IF EXISTS "appointments_access_policy" ON appointments;
DROP POLICY IF EXISTS "appointments_select_policy" ON appointments;
DROP POLICY IF EXISTS "appointments_modify_policy" ON appointments;

CREATE POLICY "appointments_access"
ON appointments
FOR ALL
TO authenticated
USING (
  patient_id = auth.uid() OR
  provider_id = auth.uid() OR
  get_user_role() = 'admin'
)
WITH CHECK (
  (provider_id = auth.uid() AND get_user_role() = 'healthcare') OR
  get_user_role() = 'admin'
);

-- Fix medical_records table policies
DROP POLICY IF EXISTS "medical_records_access_policy" ON medical_records;

CREATE POLICY "medical_records_access"
ON medical_records
FOR ALL
TO authenticated
USING (
  patient_id = auth.uid() OR
  (provider_id = auth.uid() AND get_user_role() = 'healthcare') OR
  get_user_role() = 'admin'
)
WITH CHECK (
  (provider_id = auth.uid() AND get_user_role() = 'healthcare') OR
  get_user_role() = 'admin'
);

-- Fix prescriptions table policies
DROP POLICY IF EXISTS "Admins have full access to prescriptions" ON prescriptions;
DROP POLICY IF EXISTS "Healthcare providers can manage prescriptions" ON prescriptions;
DROP POLICY IF EXISTS "Patients can view own prescriptions" ON prescriptions;

CREATE POLICY "prescriptions_access"
ON prescriptions
FOR ALL
TO authenticated
USING (
  patient_id = auth.uid() OR
  (provider_id = auth.uid() AND get_user_role() = 'healthcare') OR
  get_user_role() = 'admin'
)
WITH CHECK (
  (provider_id = auth.uid() AND get_user_role() = 'healthcare') OR
  get_user_role() = 'admin'
);

-- Fix audit_logs table policies
DROP POLICY IF EXISTS "audit_logs_admin_access" ON audit_logs;
DROP POLICY IF EXISTS "audit_logs_healthcare_access" ON audit_logs;
DROP POLICY IF EXISTS "audit_logs_regulator_access" ON audit_logs;

CREATE POLICY "audit_logs_access"
ON audit_logs
FOR SELECT
TO authenticated
USING (
  (user_id = auth.uid() AND get_user_role() = 'healthcare') OR
  get_user_role() IN ('admin', 'regulator')
);

-- Fix conversations table policies
DROP POLICY IF EXISTS "Users can view their own conversations" ON conversations;
DROP POLICY IF EXISTS "Users can create conversations" ON conversations;

CREATE POLICY "conversations_access"
ON conversations
FOR ALL
TO authenticated
USING (
  user_id = auth.uid() OR
  participant_id = auth.uid()
)
WITH CHECK (user_id = auth.uid());

-- Fix messages table policies
DROP POLICY IF EXISTS "Users can view messages in their conversations" ON messages;
DROP POLICY IF EXISTS "Users can send messages" ON messages;

CREATE POLICY "messages_access"
ON messages
FOR ALL
TO authenticated
USING (
  conversation_id IN (
    SELECT id FROM conversations
    WHERE user_id = auth.uid() OR participant_id = auth.uid()
  )
)
WITH CHECK (
  sender_id = auth.uid() AND
  conversation_id IN (
    SELECT id FROM conversations
    WHERE user_id = auth.uid() OR participant_id = auth.uid()
  )
);

-- Create optimized indexes
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_appointments_provider_patient ON appointments(provider_id, patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_patient_provider ON appointments(patient_id, provider_id);
CREATE INDEX IF NOT EXISTS idx_medical_records_provider_patient ON medical_records(provider_id, patient_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_provider_patient ON prescriptions(provider_id, patient_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_role ON audit_logs(user_id, user_role);
CREATE INDEX IF NOT EXISTS idx_conversations_participants ON conversations(user_id, participant_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id, sender_id);

-- Update statistics
ANALYZE profiles;
ANALYZE appointments;
ANALYZE medical_records;
ANALYZE prescriptions;
ANALYZE audit_logs;
ANALYZE conversations;
ANALYZE messages;