/*
# Add clinical workflows (visits) to admin_get_patient_health_summary

## Purpose
Include clinical visit records in the patient health summary so admins
reviewing indigent support can see the patient's full clinical history.

## Changes
- Add a 'clinical_workflows' key to the JSON output containing all visits
  for the patient, joined with provider full_name from profiles.
- Each visit includes: id, visit_type, status, priority, chief_complaint,
  diagnosis, treatment_plan, medications_prescribed, lab_tests_ordered,
  services, notes, follow_up_date, created_at, provider_name.
*/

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
        'phone_number', p.phone_number,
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
          'id', v.id, 'systolic_bp', v.systolic_bp, 'diastolic_bp', v.diastolic_bp,
          'heart_rate', v.heart_rate, 'temperature', v.temperature,
          'blood_glucose', v.blood_glucose, 'oxygen_saturation', v.oxygen_saturation,
          'weight', v.weight, 'height', v.height, 'respiratory_rate', v.respiratory_rate,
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
          'id', m.id, 'name', m.name, 'dosage', m.dosage, 'unit', m.unit,
          'frequency', m.frequency, 'route', m.route, 'is_active', m.is_active,
          'start_date', m.start_date, 'end_date', m.end_date,
          'prescribed_by', m.prescribed_by, 'purpose', m.purpose,
          'instructions', m.instructions, 'notes', NULL
        )
      ), '[]'::jsonb)
      FROM medications m
      WHERE m.user_id = p_patient_id AND m.is_active = true
    ),
    'symptoms', (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'id', s.id, 'symptom_name', s.symptom_name, 'severity', s.severity,
          'body_part', s.body_part, 'onset_date', s.onset_date,
          'description', s.description, 'is_resolved', s.is_resolved,
          'resolved_date', s.resolved_date
        )
      ), '[]'::jsonb)
      FROM symptoms s
      WHERE s.user_id = p_patient_id AND s.is_resolved = false
    ),
    'allergies', (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'id', a.id, 'allergen', a.allergen, 'category', a.category,
          'severity', a.severity, 'reaction', a.reaction,
          'diagnosed_date', a.diagnosed_date, 'notes', a.notes
        )
      ), '[]'::jsonb)
      FROM allergies a
      WHERE a.user_id = p_patient_id
    ),
    'immunizations', (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'id', i.id, 'vaccine_name', i.vaccine_name, 'date_administered', i.date_administered,
          'next_dose_date', i.next_dose_date, 'dose_number', i.dose_number,
          'administered_by', i.administered_by, 'notes', i.notes
        )
      ), '[]'::jsonb)
      FROM immunizations i
      WHERE i.user_id = p_patient_id
    ),
    'lab_results', (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'id', l.id, 'test_name', l.test_name, 'result_value', l.result_value,
          'result_unit', l.result_unit, 'result_text', l.result_text,
          'reference_range', l.reference_range, 'status', l.status,
          'test_date', l.test_date, 'ordered_by', l.ordered_by,
          'lab_name', l.lab_name, 'notes', l.notes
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
          'description', c.description, 'condition', c.condition
        )
      ), '[]'::jsonb)
      FROM care_plans c
      WHERE c.user_id = p_patient_id
    ),
    'clinical_workflows', (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'id', cw.id,
          'visit_type', cw.visit_type,
          'status', cw.status,
          'priority', cw.priority,
          'chief_complaint', cw.chief_complaint,
          'diagnosis', cw.diagnosis,
          'treatment_plan', cw.treatment_plan,
          'medications_prescribed', cw.medications_prescribed,
          'lab_tests_ordered', cw.lab_tests_ordered,
          'services', cw.services,
          'vital_signs', cw.vital_signs,
          'symptoms', cw.symptoms,
          'notes', cw.notes,
          'follow_up_date', cw.follow_up_date,
          'created_at', cw.created_at,
          'provider_name', COALESCE(pp.full_name, pp.first_name || ' ' || COALESCE(pp.last_name, ''), 'Unknown')
        ) ORDER BY cw.created_at DESC
      ), '[]'::jsonb)
      FROM clinical_workflows cw
      LEFT JOIN profiles pp ON pp.id = cw.provider_id
      WHERE cw.patient_id = p_patient_id
    ),
    'health_notes', (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'id', h.id, 'title', h.title, 'content', h.content,
          'category', h.category, 'created_at', h.created_at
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
