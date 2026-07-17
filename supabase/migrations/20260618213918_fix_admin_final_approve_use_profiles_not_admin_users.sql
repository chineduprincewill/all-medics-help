-- Fix admin_final_approve_healthcare_provider to look up admin via profiles table
-- (where id = auth user UUID) instead of admin_users table (which has its own UUID).
-- Admins are Supabase Auth users whose profiles.role = 'admin'.

DROP FUNCTION IF EXISTS admin_final_approve_healthcare_provider(uuid, uuid, text);

CREATE OR REPLACE FUNCTION admin_final_approve_healthcare_provider(
  p_admin_id uuid,
  p_provider_id uuid,
  p_admin_notes text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_role       text;
  v_admin_email      text;
  v_provider_name    text;
  v_provider_role    text;
  v_provider_entity  text;
  v_current_status   text;
  v_request_id       uuid;
BEGIN
  -- Look up admin in profiles table (id = supabase auth uid, role = 'admin')
  SELECT role, full_name
  INTO v_admin_role, v_admin_email
  FROM profiles
  WHERE id = p_admin_id
    AND role = 'admin';

  -- Fall back to admin_users table for legacy admin accounts
  IF v_admin_role IS NULL THEN
    SELECT role, email
    INTO v_admin_role, v_admin_email
    FROM admin_users
    WHERE id = p_admin_id
      AND is_active = true;
  END IF;

  IF v_admin_role IS NULL THEN
    RAISE EXCEPTION 'Admin not found or inactive (id: %)', p_admin_id;
  END IF;

  -- Get provider details
  SELECT
    COALESCE(first_name || ' ' || COALESCE(last_name, ''), full_name, 'Unknown'),
    role,
    entity_type,
    verification_status
  INTO v_provider_name, v_provider_role, v_provider_entity, v_current_status
  FROM profiles
  WHERE id = p_provider_id
    AND role = 'healthcare';

  IF v_provider_name IS NULL THEN
    RAISE EXCEPTION 'Healthcare provider not found (id: %)', p_provider_id;
  END IF;

  -- Already verified — idempotent
  IF v_current_status = 'verified' THEN
    RETURN jsonb_build_object(
      'success', true,
      'provider_id', p_provider_id,
      'provider_name', v_provider_name,
      'verification_status', 'verified',
      'message', format('Provider "%s" is already verified', v_provider_name),
      'was_already_verified', true
    );
  END IF;

  -- Find most recent approved regulator request
  SELECT id INTO v_request_id
  FROM regulator_verification_requests
  WHERE healthcare_provider_id = p_provider_id
    AND status IN ('approved', 'regulator_verified')
  ORDER BY created_at DESC
  LIMIT 1;

  -- Set provider as verified
  UPDATE profiles
  SET
    verification_status = 'verified',
    verified_at         = now(),
    updated_at          = now()
  WHERE id = p_provider_id;

  -- Append admin notes to verification request
  IF v_request_id IS NOT NULL THEN
    UPDATE regulator_verification_requests
    SET
      review_notes = COALESCE(review_notes, '') ||
        E'\n\n--- ADMIN FINAL APPROVAL ---\n' ||
        COALESCE(p_admin_notes, 'Final approval granted by admin'),
      updated_at = now()
    WHERE id = v_request_id;
  END IF;

  -- Audit log — user_id = provider_id (valid FK to profiles.id)
  BEGIN
    INSERT INTO audit_logs (action, entity_type, entity_id, user_id, user_role, details, status)
    VALUES (
      'update',
      'healthcare_provider',
      p_provider_id,
      p_provider_id,
      'admin',
      jsonb_build_object(
        'action_type',   'admin_final_approval',
        'admin_id',      p_admin_id,
        'admin_name',    v_admin_email,
        'admin_role',    v_admin_role,
        'provider_id',   p_provider_id,
        'provider_name', v_provider_name,
        'entity_type',   v_provider_entity,
        'previous_status', v_current_status,
        'new_status',    'verified',
        'admin_notes',   p_admin_notes,
        'request_id',    v_request_id,
        'timestamp',     now()
      ),
      'approved'
    );
  EXCEPTION WHEN OTHERS THEN
    -- Audit failure must not roll back the approval
    NULL;
  END;

  RETURN jsonb_build_object(
    'success', true,
    'provider_id', p_provider_id,
    'provider_name', v_provider_name,
    'verification_status', 'verified',
    'message', format('Final approval granted to "%s"', v_provider_name),
    'was_already_verified', false
  );

EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object(
    'success', false,
    'error', SQLERRM,
    'error_detail', SQLSTATE
  );
END;
$$;

GRANT EXECUTE ON FUNCTION admin_final_approve_healthcare_provider TO authenticated;
