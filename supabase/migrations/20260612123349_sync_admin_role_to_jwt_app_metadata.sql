-- Keep JWT app_metadata.platform_role in sync when a profile role changes
CREATE OR REPLACE FUNCTION sync_admin_app_metadata()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.role IN ('admin', 'regulator') THEN
    UPDATE auth.users
    SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb)
      || jsonb_build_object('platform_role', NEW.role, 'full_name', NEW.full_name)
    WHERE id = NEW.id;
  ELSE
    UPDATE auth.users
    SET raw_app_meta_data = (COALESCE(raw_app_meta_data, '{}'::jsonb) - 'platform_role') - 'full_name'
    WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS sync_admin_app_metadata_trigger ON profiles;
CREATE TRIGGER sync_admin_app_metadata_trigger
  AFTER INSERT OR UPDATE OF role, full_name ON profiles
  FOR EACH ROW EXECUTE FUNCTION sync_admin_app_metadata();
