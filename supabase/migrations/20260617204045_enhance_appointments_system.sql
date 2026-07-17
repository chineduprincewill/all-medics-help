-- Add new columns to appointments table
ALTER TABLE appointments
  ADD COLUMN IF NOT EXISTS venue TEXT DEFAULT 'onsite_clinic'
    CHECK (venue IN ('onsite_clinic','onsite_housecall','remote_telemedicine')),
  ADD COLUMN IF NOT EXISTS urgency TEXT DEFAULT 'routine'
    CHECK (urgency IN ('routine','urgent','emergency')),
  ADD COLUMN IF NOT EXISTS reminder_minutes INTEGER DEFAULT 60,
  ADD COLUMN IF NOT EXISTS notification_channels TEXT[] DEFAULT ARRAY['in_app'],
  ADD COLUMN IF NOT EXISTS patient_checked_in_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS provider_checked_in_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS wait_time_minutes INTEGER,
  ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS ended_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS duration_minutes INTEGER,
  ADD COLUMN IF NOT EXISTS is_no_show BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS is_waitlisted BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS payment_links JSONB DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS confirmation_notes TEXT;

-- Appointment waitlist
CREATE TABLE IF NOT EXISTS appointment_waitlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  requested_date DATE NOT NULL,
  requested_time TIME NOT NULL,
  appointment_type TEXT DEFAULT 'Consultation',
  venue TEXT DEFAULT 'onsite_clinic'
    CHECK (venue IN ('onsite_clinic','onsite_housecall','remote_telemedicine')),
  urgency TEXT DEFAULT 'routine'
    CHECK (urgency IN ('routine','urgent','emergency')),
  notes TEXT,
  notification_channels TEXT[] DEFAULT ARRAY['in_app'],
  status TEXT DEFAULT 'waiting'
    CHECK (status IN ('waiting','offered','accepted','declined','expired')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE appointment_waitlist ENABLE ROW LEVEL SECURITY;

CREATE POLICY "patients_select_waitlist" ON appointment_waitlist FOR SELECT TO authenticated
  USING (auth.uid() = patient_id);
CREATE POLICY "providers_select_waitlist" ON appointment_waitlist FOR SELECT TO authenticated
  USING (auth.uid() = provider_id);
CREATE POLICY "patients_insert_waitlist" ON appointment_waitlist FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = patient_id);
CREATE POLICY "patients_update_waitlist" ON appointment_waitlist FOR UPDATE TO authenticated
  USING (auth.uid() = patient_id);
CREATE POLICY "providers_update_waitlist" ON appointment_waitlist FOR UPDATE TO authenticated
  USING (auth.uid() = provider_id);
CREATE POLICY "patients_delete_waitlist" ON appointment_waitlist FOR DELETE TO authenticated
  USING (auth.uid() = patient_id);
