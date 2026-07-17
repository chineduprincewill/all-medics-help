CREATE OR REPLACE FUNCTION auto_add_regulator_to_licensing_authorities()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.role = 'regulator'
  AND NEW.verification_status = 'verified'
  AND (OLD.verification_status IS NULL OR OLD.verification_status != 'verified') THEN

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
    )
    ON CONFLICT (regulator_profile_id)
    WHERE regulator_profile_id IS NOT NULL
    DO UPDATE SET
      name = EXCLUDED.name,
      is_verified = true,
      verified_at = now(),
      updated_at = now();

  END IF;

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING 'Error in auto_add_regulator_to_licensing_authorities: % %', SQLERRM, SQLSTATE;
    RETURN NEW;
END;
$$;
