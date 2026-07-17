-- Add admin_access_consent column to profiles (default 'accepted')
ALTER TABLE profiles 
  ADD COLUMN IF NOT EXISTS admin_access_consent text NOT NULL DEFAULT 'accepted'
  CHECK (admin_access_consent IN ('accepted', 'declined'));

-- History table for consent changes
CREATE TABLE IF NOT EXISTS admin_access_consent_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  previous_status text NOT NULL,
  new_status text NOT NULL,
  changed_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE admin_access_consent_history ENABLE ROW LEVEL SECURITY;

-- Customers can view their own history
CREATE POLICY "select_own_consent_history" ON admin_access_consent_history
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- Only the system (via security definer function) can insert
CREATE POLICY "insert_consent_history_self" ON admin_access_consent_history
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Function to update consent and log history atomically
CREATE OR REPLACE FUNCTION update_admin_access_consent(p_new_status text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_current text;
BEGIN
  SELECT admin_access_consent INTO v_current
  FROM profiles WHERE id = auth.uid();

  IF v_current = p_new_status THEN
    RETURN; -- no change
  END IF;

  -- Log history
  INSERT INTO admin_access_consent_history (user_id, previous_status, new_status)
  VALUES (auth.uid(), v_current, p_new_status);

  -- Update profile
  UPDATE profiles SET admin_access_consent = p_new_status WHERE id = auth.uid();
END;
$$;

-- Function to read patient consent (for providers checking before submitting request)
CREATE OR REPLACE FUNCTION get_patient_admin_access_consent(p_patient_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_consent text;
BEGIN
  SELECT admin_access_consent INTO v_consent FROM profiles WHERE id = p_patient_id;
  RETURN COALESCE(v_consent, 'accepted');
END;
$$;
