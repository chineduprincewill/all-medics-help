
-- Add health record PIN to profiles (default '0000')
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS health_record_pin TEXT DEFAULT '0000' CHECK (health_record_pin ~ '^\d{4}$');

-- Record access requests (provider → admin when patient can't provide PIN)
CREATE TABLE IF NOT EXISTS record_access_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  urgency TEXT NOT NULL DEFAULT 'routine' CHECK (urgency IN ('routine', 'urgent', 'emergency')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'denied')),
  admin_notes TEXT,
  reviewed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE record_access_requests ENABLE ROW LEVEL SECURITY;

-- Provider can insert their own requests
CREATE POLICY "provider_insert_access_request" ON record_access_requests
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = provider_id);

-- Provider can view their own requests
CREATE POLICY "provider_select_own_requests" ON record_access_requests
  FOR SELECT TO authenticated USING (auth.uid() = provider_id);

-- Patient can view requests about them
CREATE POLICY "patient_view_requests_about_them" ON record_access_requests
  FOR SELECT TO authenticated USING (auth.uid() = patient_id);

-- Secure function to verify patient's health record PIN (never exposes PIN to client)
CREATE OR REPLACE FUNCTION verify_health_record_pin(p_patient_id UUID, p_pin TEXT)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = p_patient_id
      AND COALESCE(health_record_pin, '0000') = p_pin
  );
$$;

-- Allow any authenticated user to call this function
GRANT EXECUTE ON FUNCTION verify_health_record_pin(UUID, TEXT) TO authenticated;

-- Function to update the patient's own health record PIN
CREATE OR REPLACE FUNCTION update_health_record_pin(new_pin TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF new_pin !~ '^\d{4}$' THEN
    RAISE EXCEPTION 'PIN must be exactly 4 digits';
  END IF;
  UPDATE profiles SET health_record_pin = new_pin WHERE id = auth.uid();
END;
$$;

GRANT EXECUTE ON FUNCTION update_health_record_pin(TEXT) TO authenticated;
