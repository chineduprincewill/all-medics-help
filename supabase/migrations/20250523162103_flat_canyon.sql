-- Drop and recreate the handle_new_user function with improved validation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  -- Get values from metadata with validation
  role_value text := COALESCE(NEW.raw_user_meta_data->>'role', 'customer');
  full_name_value text := COALESCE(NEW.raw_user_meta_data->>'full_name', '');
  terms_accepted_value boolean := COALESCE((NEW.raw_user_meta_data->>'terms_accepted')::boolean, false);
  terms_accepted_at_value timestamptz := CASE WHEN terms_accepted_value THEN now() ELSE null END;
  first_name_value text;
  last_name_value text;
BEGIN
  -- Check if profile already exists
  IF EXISTS (
    SELECT 1 FROM public.profiles WHERE id = NEW.id
  ) THEN
    RETURN NEW;
  END IF;

  -- Validate required fields
  IF role_value NOT IN ('customer', 'healthcare', 'regulator') THEN
    RAISE EXCEPTION 'Invalid role: %', role_value;
  END IF;

  IF full_name_value = '' THEN
    RAISE EXCEPTION 'Full name is required';
  END IF;

  IF NOT terms_accepted_value THEN
    RAISE EXCEPTION 'Terms must be accepted';
  END IF;

  -- Determine how to split or assign names based on role
  IF role_value = 'customer' THEN
    -- For customers, split full name into first and last name
    first_name_value := split_part(full_name_value, ' ', 1);
    last_name_value := nullif(
      trim(
        array_to_string(
          array_remove(
            string_to_array(full_name_value, ' '),
            split_part(full_name_value, ' ', 1)
          ),
          ' '
        )
      ),
      ''
    );
  ELSE
    -- For healthcare and regulator roles, use full name as first_name
    first_name_value := full_name_value;
    last_name_value := '';
  END IF;

  -- Insert into profiles
  INSERT INTO public.profiles (
    id,
    role,
    full_name,
    first_name,
    last_name,
    email_verified,
    account_status,
    verification_status,
    terms_accepted,
    terms_accepted_at
  )
  VALUES (
    NEW.id,
    role_value,
    full_name_value,
    first_name_value,
    last_name_value,
    false,
    'active',
    'pending',
    terms_accepted_value,
    terms_accepted_at_value
  );

  RETURN NEW;
EXCEPTION
  WHEN unique_violation THEN
    -- Handle concurrent inserts gracefully
    RETURN NEW;
  WHEN check_violation THEN
    RAISE EXCEPTION 'Invalid profile data: %', SQLERRM;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();