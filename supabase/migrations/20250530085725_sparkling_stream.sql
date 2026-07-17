-- Drop existing trigger and function
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user CASCADE;

-- Create improved handle_new_user function
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS trigger 
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_role text;
  v_full_name text;
  v_terms_accepted boolean;
  v_first_name text;
  v_last_name text;
BEGIN
  -- Get and validate metadata
  v_role := COALESCE(NEW.raw_user_meta_data->>'role', 'customer');
  v_full_name := COALESCE(NEW.raw_user_meta_data->>'full_name', '');
  v_terms_accepted := COALESCE((NEW.raw_user_meta_data->>'terms_accepted')::boolean, false);

  -- Validate required fields
  IF v_role NOT IN ('customer', 'healthcare', 'regulator') THEN
    RAISE EXCEPTION 'Invalid role: %', v_role;
  END IF;

  IF v_full_name = '' THEN
    RAISE EXCEPTION 'Full name is required';
  END IF;

  IF NOT v_terms_accepted THEN
    RAISE EXCEPTION 'Terms must be accepted';
  END IF;

  -- Process name based on role
  IF v_role = 'customer' THEN
    v_first_name := split_part(v_full_name, ' ', 1);
    v_last_name := nullif(
      trim(
        array_to_string(
          array_remove(
            string_to_array(v_full_name, ' '),
            v_first_name
          ),
          ' '
        )
      ),
      ''
    );
    
    IF v_last_name IS NULL THEN
      RAISE EXCEPTION 'Last name is required for customers';
    END IF;
  ELSE
    v_first_name := v_full_name;
    v_last_name := NULL;
  END IF;

  -- Insert profile with transaction protection
  BEGIN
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
      v_role,
      v_full_name,
      v_first_name,
      v_last_name,
      false,
      'active',
      'pending',
      true,
      now()
    );
  EXCEPTION 
    WHEN unique_violation THEN
      -- Profile already exists, ignore
      NULL;
    WHEN check_violation THEN
      RAISE EXCEPTION 'Invalid profile data: %', SQLERRM;
  END;

  RETURN NEW;
END;
$$;

-- Recreate trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Update RLS policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_policy" ON public.profiles;

-- Create optimized policies using subqueries
CREATE POLICY "profiles_select_policy"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    id = (SELECT auth.uid()) OR 
    id IN (
      SELECT provider_id FROM appointments WHERE patient_id = (SELECT auth.uid())
      UNION
      SELECT patient_id FROM appointments WHERE provider_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "profiles_update_policy"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

-- Add missing indexes
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_email_verified ON public.profiles(email_verified);
CREATE INDEX IF NOT EXISTS idx_profiles_account_status ON public.profiles(account_status);
CREATE INDEX IF NOT EXISTS idx_profiles_verification_status ON public.profiles(verification_status);

-- Update constraints
ALTER TABLE public.profiles
DROP CONSTRAINT IF EXISTS profiles_role_check,
DROP CONSTRAINT IF EXISTS first_name_check,
DROP CONSTRAINT IF EXISTS last_name_check;

ALTER TABLE public.profiles
ADD CONSTRAINT profiles_role_check 
  CHECK (role IN ('customer', 'healthcare', 'regulator', 'admin')),
ADD CONSTRAINT first_name_check 
  CHECK (first_name ~ '^[A-Za-z\-\s]+$'),
ADD CONSTRAINT last_name_check 
  CHECK (
    (role != 'customer') OR 
    (last_name IS NOT NULL AND length(trim(last_name)) > 1 AND last_name ~ '^[A-Za-z\-\s]+$')
  );

-- Update statistics
ANALYZE public.profiles;