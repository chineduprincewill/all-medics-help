/*
# Add fulfillment tracking and admin patient health record access for Indigent Support

## Purpose
Three changes:
1. Track whether approved support requests were actually provided (fulfilled).
2. Add admin RPC function to mark an approved support request as fulfilled.
3. Add admin RPC function to fetch a patient's health records for review.

## Changes

### 1. New Columns
- `indigent_support_requests.fulfilled_at` (timestamptz, nullable)
- `indigent_support_requests.fulfilled_by` (uuid, nullable)

### 2. New Admin RPC Functions
- `admin_fulfill_indigent_support_request(p_request_id uuid, p_notes text)`
- `admin_get_patient_health_summary(p_patient_id uuid)` — returns JSON with
  profile, vital_signs, medications, symptoms, allergies, immunizations,
  lab_results, care_plans, health_notes.

### 3. Updated Functions
- `admin_get_indigent_support_requests` — DROP and recreate to add
  fulfilled_at and fulfilled_by columns to the return type.

### Important Notes
1. Uses existing 'fulfilled' value in status CHECK constraint.
2. admin_get_patient_health_summary returns JSON aggregating multiple tables.
3. All admin checks use qualified admin_users.id to avoid ambiguity.
*/
-- 1. Add fulfillment columns
ALTER TABLE indigent_support_requests
  ADD COLUMN IF NOT EXISTS fulfilled_at timestamptz;

ALTER TABLE indigent_support_requests
  ADD COLUMN IF NOT EXISTS fulfilled_by uuid;

-- 2. Admin RPC: mark an approved support request as fulfilled
CREATE OR REPLACE FUNCTION public.admin_fulfill_indigent_support_request(
  p_request_id uuid,
  p_notes text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM admin_users
    WHERE admin_users.id = auth.uid() AND admin_users.is_active = true
  ) THEN
    RAISE EXCEPTION 'Only administrators can perform this action';
  END IF;

  UPDATE indigent_support_requests
  SET
    status = 'fulfilled',
    fulfilled_at = now(),
    fulfilled_by = auth.uid(),
    admin_review_notes = COALESCE(p_notes, admin_review_notes),
    updated_at = now()
  WHERE id = p_request_id AND status = 'approved';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Request not found or not in approved status';
  END IF;
END;
$function$;

-- 3. Admin RPC: get patient health summary for indigent review
CREATE OR REPLACE FUNCTION public.admin_get_patient_health_summary(p_patient_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_result jsonb;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM admin_users
    WHERE admin_users.id = auth.uid() AND admin_users.is_active = true
  ) THEN
    RAISE EXCEPTION 'Only administrators can access this data';
  END IF;

  SELECT jsonb_build_object(
    'profile', (
      SELECT jsonb_build_object(
        'id', p.id,
        'full_name', COALESCE(p.full_name, p.first_name || ' ' || COALESCE(p.last_name, ''), 'Unknown'),
        'email', u.email,
        'date_of_birth', p.date_of_birth,
        'gender', p.gender,
        'phone', p.phone,
        'role', p.role,
        'verification_status', p.verification_status,
        'created_at', p.created_at
      )
      FROM profiles p
      LEFT JOIN auth.users u ON u.id = p.id
      WHERE p.id = p_patient_id
    ),
    'vital_signs', (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'id', v.id, 'systolic', v.systolic, 'diastolic', v.diastolic,
          'heart_rate', v.heart_rate, 'temperature', v.temperature,
          'blood_glucose', v.blood_glucose, 'oxygen_saturation', v.oxygen_saturation,
          'recorded_at', v.recorded_at, 'notes', v.notes
        ) ORDER BY v.recorded_at DESC
      ), '[]'::jsonb)
      FROM (
        SELECT * FROM vital_signs WHERE user_id = p_patient_id
        ORDER BY recorded_at DESC LIMIT 10
      ) v
    ),
    'medications', (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'id', m.id, 'name', m.name, 'dosage', m.dosage,
          'frequency', m.frequency, 'is_active', m.is_active,
          'start_date', m.start_date, 'notes', m.notes
        )
      ), '[]'::jsonb)
      FROM medications m
      WHERE m.user_id = p_patient_id AND m.is_active = true
    ),
    'symptoms', (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'id', s.id, 'name', s.name, 'severity', s.severity,
          'is_resolved', s.is_resolved, 'recorded_at', s.recorded_at,
          'notes', s.notes
        )
      ), '[]'::jsonb)
      FROM symptoms s
      WHERE s.user_id = p_patient_id AND s.is_resolved = false
    ),
    'allergies', (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'id', a.id, 'name', a.name, 'severity', a.severity,
          'reaction', a.reaction, 'notes', a.notes
        )
      ), '[]'::jsonb)
      FROM allergies a
      WHERE a.user_id = p_patient_id
    ),
    'immunizations', (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'id', i.id, 'vaccine_name', i.vaccine_name, 'date_administered', i.date_administered,
          'next_dose_date', i.next_dose_date, 'notes', i.notes
        )
      ), '[]'::jsonb)
      FROM immunizations i
      WHERE i.user_id = p_patient_id
    ),
    'lab_results', (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'id', l.id, 'test_name', l.test_name, 'result', l.result,
          'unit', l.unit, 'reference_range', l.reference_range,
          'test_date', l.test_date, 'notes', l.notes
        ) ORDER BY l.test_date DESC
      ), '[]'::jsonb)
      FROM (
        SELECT * FROM lab_results WHERE user_id = p_patient_id
        ORDER BY test_date DESC LIMIT 10
      ) l
    ),
    'care_plans', (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'id', c.id, 'title', c.title, 'status', c.status,
          'start_date', c.start_date, 'end_date', c.end_date,
          'description', c.description
        )
      ), '[]'::jsonb)
      FROM care_plans c
      WHERE c.user_id = p_patient_id
    ),
    'health_notes', (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'id', h.id, 'title', h.title, 'content', h.content,
          'created_at', h.created_at
        ) ORDER BY h.created_at DESC
      ), '[]'::jsonb)
      FROM (
        SELECT * FROM health_notes WHERE user_id = p_patient_id
        ORDER BY created_at DESC LIMIT 10
      ) h
    )
  ) INTO v_result;

  IF v_result IS NULL THEN
    RAISE EXCEPTION 'Patient not found';
  END IF;

  RETURN v_result;
END;
$function$;

-- 4. Update admin_get_indigent_support_requests: DROP first (return type changed)
DROP FUNCTION IF EXISTS public.admin_get_indigent_support_requests(text);

CREATE OR REPLACE FUNCTION public.admin_get_indigent_support_requests(p_status text DEFAULT NULL)
RETURNS TABLE(
  id uuid,
  assessment_id uuid,
  user_id uuid,
  user_name text,
  user_email text,
  request_type text,
  amount_requested numeric,
  approved_amount numeric,
  currency text,
  justification text,
  status text,
  admin_review_notes text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  fulfilled_at timestamptz,
  fulfilled_by uuid,
  created_at timestamptz,
  assessment_status text,
  is_situational boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM admin_users
    WHERE admin_users.id = auth.uid() AND admin_users.is_active = true
  ) THEN
    RAISE EXCEPTION 'Only administrators can access this data';
  END IF;

  RETURN QUERY
  SELECT
    r.id,
    r.assessment_id,
    r.user_id,
    COALESCE(p.full_name, p.first_name || ' ' || COALESCE(p.last_name, ''), 'Unknown')::text,
    COALESCE(u.email, '')::text,
    r.request_type,
    r.amount_requested,
    r.approved_amount,
    r.currency,
    r.justification,
    r.status,
    r.admin_review_notes,
    r.reviewed_by,
    r.reviewed_at,
    r.fulfilled_at,
    r.fulfilled_by,
    r.created_at,
    a.status,
    COALESCE(a.is_situational, false)
  FROM indigent_support_requests r
  LEFT JOIN indigent_status_assessments a ON a.id = r.assessment_id
  LEFT JOIN profiles p ON p.id = r.user_id
  LEFT JOIN auth.users u ON u.id = r.user_id
  WHERE p_status IS NULL OR r.status = p_status
  ORDER BY r.created_at DESC;
END;
$function$;
