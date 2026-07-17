CREATE OR REPLACE FUNCTION auto_add_regulator_to_licensing_authorities()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Only proceed if this is a regulator being verified
  IF NEW.role = 'regulator'
  AND NEW.verification_status = 'verified'
  AND (OLD.verification_status IS NULL OR OLD.verification_status != 'verified') THEN

    -- Check if licensing authority already exists by name and update it
    IF EXISTS (
      SELECT 1 FROM licensing_authorities
      WHERE name = NEW.full_name
    ) THEN
      UPDATE licensing_authorities
      SET
        regulator_profile_id = NEW.id,
        is_verified = true,
        verified_at = now(),
        updated_at = now()
      WHERE name = NEW.full_name
        AND regulator_profile_id IS NULL;
    ELSE
      -- Create new licensing authority entry
      INSERT INTO licensing_authorities (
        name,
        country,
        country_id,
        specialization_id,
        website,
        regulator_profile_id,
        is_verified,
        verified_at
      ) VALUES (
        NEW.full_name,
        (SELECT name FROM countries WHERE id = NEW.country_id),
        NEW.country_id,
        NEW.specialization_id,
        NEW.website,
        NEW.id,
        true,
        now()
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$;
