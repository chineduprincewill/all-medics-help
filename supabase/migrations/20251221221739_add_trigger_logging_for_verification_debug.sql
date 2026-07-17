/*
  # Add Trigger Logging for Verification Status Debug

  1. Purpose
    - Add logging to understand why verification_status reverts from 'verified' to 'regulator_verified'
    - This will help us identify which trigger or process is causing the reversion

  2. Changes
    - Create a debug log table
    - Add logging to auto_create_regulator_verification_request function
    - Add logging to revert_verification_on_license_update function

  3. Notes
    - This is temporary debugging code to identify the root cause
    - Can be removed after issue is resolved
*/

-- Create debug log table
CREATE TABLE IF NOT EXISTS verification_debug_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz DEFAULT now(),
  profile_id uuid,
  trigger_name text,
  old_verification_status text,
  new_verification_status text,
  old_completion_percentage integer,
  new_completion_percentage integer,
  message text,
  context jsonb
);

-- Enable RLS on debug logs
ALTER TABLE verification_debug_logs ENABLE ROW LEVEL SECURITY;

-- Allow admins to read debug logs
CREATE POLICY "Admins can read verification debug logs"
  ON verification_debug_logs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Update auto_create_regulator_verification_request with logging
CREATE OR REPLACE FUNCTION auto_create_regulator_verification_request()
RETURNS TRIGGER AS $$
DECLARE
  v_regulator_id uuid;
  v_existing_request uuid;
BEGIN
  -- Log trigger execution
  INSERT INTO verification_debug_logs (
    profile_id, trigger_name, old_verification_status, new_verification_status,
    old_completion_percentage, new_completion_percentage, message, context
  ) VALUES (
    NEW.id, 'auto_create_verification_request',
    OLD.verification_status, NEW.verification_status,
    OLD.profile_completion_percentage, NEW.profile_completion_percentage,
    'Trigger fired', jsonb_build_object(
      'role', NEW.role,
      'licensing_authority_id', NEW.licensing_authority_id
    )
  );

  -- Only proceed if this is a healthcare provider with 100% completion
  IF NEW.role = 'healthcare' 
     AND NEW.profile_completion_percentage = 100 
     AND NEW.licensing_authority_id IS NOT NULL
     AND (
       (OLD.profile_completion_percentage IS NULL OR OLD.profile_completion_percentage < 100)
       OR
       (OLD.verification_status = 'rejected' AND NEW.verification_status = 'pending')
     ) THEN
    
    -- Get the regulator_id from licensing_authorities
    SELECT regulator_profile_id INTO v_regulator_id
    FROM licensing_authorities
    WHERE id = NEW.licensing_authority_id;

    -- Check if there's already a pending or under_review request
    SELECT id INTO v_existing_request
    FROM regulator_verification_requests
    WHERE healthcare_provider_id = NEW.id
      AND status IN ('pending', 'under_review')
    LIMIT 1;

    -- Only create if no existing pending/under_review request
    IF v_existing_request IS NULL AND v_regulator_id IS NOT NULL THEN
      -- Mark any rejected requests as superseded
      UPDATE regulator_verification_requests
      SET 
        status = 'superseded',
        review_notes = 'Provider completed profile and resubmitted for verification',
        updated_at = now()
      WHERE healthcare_provider_id = NEW.id
        AND status = 'rejected';

      INSERT INTO regulator_verification_requests (
        healthcare_provider_id,
        regulator_id,
        licensing_authority_id,
        status,
        submitted_at,
        provider_data_snapshot
      ) VALUES (
        NEW.id,
        v_regulator_id,
        NEW.licensing_authority_id,
        'pending',
        now(),
        jsonb_build_object(
          'first_name', NEW.first_name,
          'last_name', NEW.last_name,
          'specialization_id', NEW.specialization_id,
          'sub_specialty', NEW.sub_specialty,
          'license_number', NEW.license_number,
          'registration_number', NEW.registration_number,
          'registration_date', NEW.registration_date,
          'license_expiration_date', NEW.license_expiration_date,
          'license_image_url', NEW.license_image_url,
          'country_id', NEW.country_id,
          'state_id', NEW.state_id,
          'city_id', NEW.city_id,
          'professional_email', NEW.professional_email,
          'entity_type', NEW.entity_type
        )
      );

      INSERT INTO verification_debug_logs (
        profile_id, trigger_name, message
      ) VALUES (
        NEW.id, 'auto_create_verification_request',
        'Created new verification request'
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update revert_verification_on_license_update with logging
CREATE OR REPLACE FUNCTION revert_verification_on_license_update()
RETURNS TRIGGER AS $$
DECLARE
  v_regulator_id uuid;
  v_has_rejected_request boolean;
BEGIN
  -- Log trigger execution
  INSERT INTO verification_debug_logs (
    profile_id, trigger_name, old_verification_status, new_verification_status,
    message, context
  ) VALUES (
    NEW.id, 'revert_verification_on_license_update',
    OLD.verification_status, NEW.verification_status,
    'Trigger fired', jsonb_build_object(
      'role', NEW.role,
      'old_license_number', OLD.license_number,
      'new_license_number', NEW.license_number,
      'old_license_expiration', OLD.license_expiration_date,
      'new_license_expiration', NEW.license_expiration_date
    )
  );

  -- Only proceed if this is a healthcare provider
  IF NEW.role = 'healthcare' THEN

    -- Check if there's a rejected verification request
    SELECT EXISTS (
      SELECT 1
      FROM regulator_verification_requests
      WHERE healthcare_provider_id = NEW.id
      AND status = 'rejected'
      ORDER BY created_at DESC
      LIMIT 1
    ) INTO v_has_rejected_request;

    -- Handle regulator_verified providers updating license (NOT admin-verified)
    -- Admin-verified providers (status='verified') should NOT revert automatically
    IF OLD.verification_status = 'regulator_verified'
       AND (OLD.license_number IS DISTINCT FROM NEW.license_number
            OR OLD.license_expiration_date IS DISTINCT FROM NEW.license_expiration_date) THEN

      INSERT INTO verification_debug_logs (
        profile_id, trigger_name, message
      ) VALUES (
        NEW.id, 'revert_verification_on_license_update',
        'Reverting regulator_verified status due to license change'
      );

      -- Revert verification status to pending
      NEW.verification_status := 'pending';
      NEW.verified_at := NULL;

      -- Mark all existing verification requests as superseded
      UPDATE regulator_verification_requests
      SET
        status = 'superseded',
        review_notes = 'License information was updated, new verification required',
        updated_at = now()
      WHERE healthcare_provider_id = NEW.id
        AND status IN ('pending', 'under_review', 'approved', 'rejected');

      -- Get the regulator_id from licensing_authorities
      SELECT regulator_profile_id INTO v_regulator_id
      FROM licensing_authorities
      WHERE id = NEW.licensing_authority_id;

      -- Create new verification request if profile is complete and regulator exists
      IF NEW.profile_completion_percentage = 100 AND v_regulator_id IS NOT NULL THEN
        INSERT INTO regulator_verification_requests (
          healthcare_provider_id,
          regulator_id,
          licensing_authority_id,
          status,
          submitted_at,
          provider_data_snapshot
        ) VALUES (
          NEW.id,
          v_regulator_id,
          NEW.licensing_authority_id,
          'pending',
          now(),
          jsonb_build_object(
            'first_name', NEW.first_name,
            'last_name', NEW.last_name,
            'specialization_id', NEW.specialization_id,
            'sub_specialty', NEW.sub_specialty,
            'license_number', NEW.license_number,
            'registration_number', NEW.registration_number,
            'registration_date', NEW.registration_date,
            'license_expiration_date', NEW.license_expiration_date,
            'license_image_url', NEW.license_image_url,
            'country_id', NEW.country_id,
            'state_id', NEW.state_id,
            'city_id', NEW.city_id,
            'professional_email', NEW.professional_email,
            'entity_type', NEW.entity_type,
            'update_reason', 'License information updated'
          )
        );
      END IF;

    -- Handle providers with rejected verification requests updating license
    ELSIF v_has_rejected_request
       AND (OLD.license_number IS DISTINCT FROM NEW.license_number
            OR OLD.license_expiration_date IS DISTINCT FROM NEW.license_expiration_date
            OR OLD.registration_number IS DISTINCT FROM NEW.registration_number) THEN

      INSERT INTO verification_debug_logs (
        profile_id, trigger_name, message
      ) VALUES (
        NEW.id, 'revert_verification_on_license_update',
        'Handling rejected provider license update'
      );

      -- Mark all existing verification requests as superseded
      UPDATE regulator_verification_requests
      SET
        status = 'superseded',
        review_notes = 'Provider updated license information and resubmitted for verification',
        updated_at = now()
      WHERE healthcare_provider_id = NEW.id
        AND status IN ('pending', 'under_review', 'approved', 'rejected');

      -- Get the regulator_id from licensing_authorities
      SELECT regulator_profile_id INTO v_regulator_id
      FROM licensing_authorities
      WHERE id = NEW.licensing_authority_id;

      -- Create new verification request if profile is complete and regulator exists
      IF NEW.profile_completion_percentage = 100 AND v_regulator_id IS NOT NULL THEN
        INSERT INTO regulator_verification_requests (
          healthcare_provider_id,
          regulator_id,
          licensing_authority_id,
          status,
          submitted_at,
          provider_data_snapshot
        ) VALUES (
          NEW.id,
          v_regulator_id,
          NEW.licensing_authority_id,
          'pending',
          now(),
          jsonb_build_object(
            'first_name', NEW.first_name,
            'last_name', NEW.last_name,
            'specialization_id', NEW.specialization_id,
            'sub_specialty', NEW.sub_specialty,
            'license_number', NEW.license_number,
            'registration_number', NEW.registration_number,
            'registration_date', NEW.registration_date,
            'license_expiration_date', NEW.license_expiration_date,
            'license_image_url', NEW.license_image_url,
            'country_id', NEW.country_id,
            'state_id', NEW.state_id,
            'city_id', NEW.city_id,
            'professional_email', NEW.professional_email,
            'entity_type', NEW.entity_type,
            'update_reason', 'Resubmission after rejection with updated license information'
          )
        );
      END IF;
    ELSE
      INSERT INTO verification_debug_logs (
        profile_id, trigger_name, message
      ) VALUES (
        NEW.id, 'revert_verification_on_license_update',
        'No action taken - conditions not met'
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;