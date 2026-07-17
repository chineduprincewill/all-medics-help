-- Security definer function so any session participant (patient or provider)
-- can save a health note for both themselves AND the other participant
-- without needing a healthcare-role INSERT policy for the other user.
CREATE OR REPLACE FUNCTION save_session_health_notes(
  p_session_id uuid,
  p_title      text,
  p_content    text,
  p_category   text DEFAULT 'consultation'
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_provider_id uuid;
  v_patient_id  uuid;
BEGIN
  SELECT provider_id, patient_id
    INTO v_provider_id, v_patient_id
    FROM telemedicine_sessions
   WHERE id = p_session_id
     AND (provider_id = auth.uid() OR patient_id = auth.uid());

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Not a participant of session %', p_session_id;
  END IF;

  INSERT INTO health_notes (user_id, title, content, category)
  VALUES (v_provider_id, p_title, p_content, p_category)
  ON CONFLICT DO NOTHING;

  INSERT INTO health_notes (user_id, title, content, category)
  VALUES (v_patient_id, p_title, p_content, p_category)
  ON CONFLICT DO NOTHING;
END;
$$;
