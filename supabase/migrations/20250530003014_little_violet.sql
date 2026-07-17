-- Add missing indexes for foreign keys
CREATE INDEX IF NOT EXISTS idx_appointments_patient_id ON appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_provider_id ON appointments(provider_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_conversations_participant_id ON conversations(participant_id);
CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_medical_history_patient_id ON medical_history(patient_id);
CREATE INDEX IF NOT EXISTS idx_medical_records_patient_id ON medical_records(patient_id);
CREATE INDEX IF NOT EXISTS idx_medical_records_provider_id ON medical_records(provider_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_receiver_id ON messages(receiver_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_patient_id ON prescriptions(patient_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_provider_id ON prescriptions(provider_id);
CREATE INDEX IF NOT EXISTS idx_product_inventory_product_id ON product_inventory(product_id);

-- Remove duplicate indexes
DROP INDEX IF EXISTS profiles_first_name_idx;
DROP INDEX IF EXISTS profiles_terms_accepted_idx;

-- Fix function search paths
ALTER FUNCTION public.handle_new_user() SET search_path = public;
ALTER FUNCTION public.calculate_distance(float8, float8, float8, float8) SET search_path = public;
ALTER FUNCTION public.create_audit_log() SET search_path = public;
ALTER FUNCTION public.log_inventory_change() SET search_path = public;
ALTER FUNCTION public.update_conversation_timestamp() SET search_path = public;
ALTER FUNCTION public.update_product_stock_status() SET search_path = public;
ALTER FUNCTION public.update_updated_at_column() SET search_path = public;
ALTER FUNCTION public.update_login_stats() SET search_path = public;
ALTER FUNCTION public.validate_emergency_contact() SET search_path = public;

-- Optimize RLS policies by combining multiple permissive policies
CREATE OR REPLACE FUNCTION auth_uid() RETURNS uuid AS $$
  SELECT nullif(current_setting('request.jwt.claims', true)::json->>'sub', '')::uuid;
$$ LANGUAGE sql STABLE;

-- Update appointments policies
DROP POLICY IF EXISTS "Admins have full access to appointments" ON appointments;
DROP POLICY IF EXISTS "Healthcare providers can manage their appointments" ON appointments;
DROP POLICY IF EXISTS "Patients can view and manage their appointments" ON appointments;

CREATE POLICY "appointments_access_policy" ON appointments
FOR ALL TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth_uid() AND role = 'admin')
  OR (provider_id = auth_uid() AND EXISTS (
    SELECT 1 FROM profiles WHERE id = auth_uid() AND role = 'healthcare'
  ))
  OR patient_id = auth_uid()
)
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth_uid() AND role = 'admin')
  OR (provider_id = auth_uid() AND EXISTS (
    SELECT 1 FROM profiles WHERE id = auth_uid() AND role = 'healthcare'
  ))
  OR patient_id = auth_uid()
);

-- Update medical_records policies similarly
DROP POLICY IF EXISTS "Admins have full access to medical records" ON medical_records;
DROP POLICY IF EXISTS "Healthcare providers can manage medical records" ON medical_records;
DROP POLICY IF EXISTS "Patients can view own medical records" ON medical_records;

CREATE POLICY "medical_records_access_policy" ON medical_records
FOR ALL TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth_uid() AND role = 'admin')
  OR (provider_id = auth_uid() AND EXISTS (
    SELECT 1 FROM profiles WHERE id = auth_uid() AND role = 'healthcare'
  ))
  OR patient_id = auth_uid()
)
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth_uid() AND role = 'admin')
  OR (provider_id = auth_uid() AND EXISTS (
    SELECT 1 FROM profiles WHERE id = auth_uid() AND role = 'healthcare'
  ))
);

-- Add missing constraints
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_role_check 
  CHECK (role IN ('customer', 'healthcare', 'regulator', 'admin'));

-- Update statistics
ANALYZE appointments;
ANALYZE medical_records;
ANALYZE prescriptions;
ANALYZE profiles;
ANALYZE conversations;
ANALYZE messages;
ANALYZE product_inventory;
ANALYZE products;