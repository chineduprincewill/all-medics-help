-- Drop existing trigger and RPC function
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.create_user_profile;

-- Create or replace the handle_new_user function with search_path
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS trigger 
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  first_name text;
  last_name text;
BEGIN
  -- Check if profile already exists
  IF EXISTS (
    SELECT 1 FROM public.profiles WHERE id = NEW.id
  ) THEN
    RETURN NEW;
  END IF;

  -- Get role and full name from metadata
  IF NOT (NEW.raw_user_meta_data ? 'role') THEN
    RAISE EXCEPTION 'Role is required';
  END IF;

  IF NOT (NEW.raw_user_meta_data ? 'full_name') THEN
    RAISE EXCEPTION 'Full name is required';
  END IF;

  -- Process name based on role
  IF NEW.raw_user_meta_data->>'role' = 'customer' THEN
    first_name := split_part(NEW.raw_user_meta_data->>'full_name', ' ', 1);
    last_name := nullif(
      trim(
        array_to_string(
          array_remove(
            string_to_array(NEW.raw_user_meta_data->>'full_name', ' '),
            split_part(NEW.raw_user_meta_data->>'full_name', ' ', 1)
          ),
          ' '
        )
      ),
      ''
    );
  ELSE
    first_name := NEW.raw_user_meta_data->>'full_name';
    last_name := '';
  END IF;

  -- Create profile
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
  ) VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'role',
    NEW.raw_user_meta_data->>'full_name',
    first_name,
    last_name,
    false,
    'active',
    'pending',
    COALESCE((NEW.raw_user_meta_data->>'terms_accepted')::boolean, false),
    CASE 
      WHEN (NEW.raw_user_meta_data->>'terms_accepted')::boolean = true 
      THEN now()
      ELSE null 
    END
  );

  RETURN NEW;
END;
$$;

-- Create trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Update RLS policies
DROP POLICY IF EXISTS "profiles_insert_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_policy" ON public.profiles;

-- Create simplified policies
CREATE POLICY "profiles_select_policy"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = id OR id IN (
    SELECT provider_id FROM appointments WHERE patient_id = (SELECT auth.uid())
    UNION
    SELECT patient_id FROM appointments WHERE provider_id = (SELECT auth.uid())
  ));

CREATE POLICY "profiles_update_policy"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);