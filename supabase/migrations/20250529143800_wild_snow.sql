-- Drop existing trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create RPC function
CREATE OR REPLACE FUNCTION public.create_user_profile(
  user_id uuid,
  role text,
  full_name text,
  terms_accepted boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  first_name text;
  last_name text;
BEGIN
  -- Input validation
  IF role NOT IN ('customer', 'healthcare', 'regulator') THEN
    RAISE EXCEPTION 'Invalid role: %', role;
  END IF;

  IF full_name IS NULL OR length(trim(full_name)) = 0 THEN
    RAISE EXCEPTION 'Full name is required';
  END IF;

  IF NOT terms_accepted THEN
    RAISE EXCEPTION 'Terms must be accepted';
  END IF;

  -- Name processing
  IF role = 'customer' THEN
    first_name := split_part(full_name, ' ', 1);
    last_name := nullif(trim(array_to_string(array_remove(string_to_array(full_name, ' '), split_part(full_name, ' ', 1)), ' ')), '');
  ELSE
    first_name := full_name;
    last_name := '';
  END IF;

  -- Duplicate check
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = user_id) THEN
    RETURN;
  END IF;

  -- Profile creation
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
    user_id,
    role,
    full_name,
    first_name,
    last_name,
    false,
    'active',
    'pending',
    terms_accepted,
    CASE WHEN terms_accepted THEN now() ELSE null END
  );
END;
$$;

-- Grant execution permission
GRANT EXECUTE ON FUNCTION public.create_user_profile(uuid, text, text, boolean) TO authenticated;

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Drop all existing policies
DO $$ BEGIN
  -- Drop each policy individually in a safe way
  DROP POLICY IF EXISTS "Allow self insert" ON public.profiles;
  DROP POLICY IF EXISTS "Insert by RPC" ON public.profiles;
  DROP POLICY IF EXISTS "Enable select for users based on user_id" ON public.profiles;
  DROP POLICY IF EXISTS "Enable update for users based on user_id" ON public.profiles;
  DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
  DROP POLICY IF EXISTS "Users can view related profiles" ON public.profiles;
  DROP POLICY IF EXISTS "Users can view and edit own profile" ON public.profiles;
  DROP POLICY IF EXISTS "Users can manage own profile" ON public.profiles;
  DROP POLICY IF EXISTS "Enable basic profile access" ON public.profiles;
  DROP POLICY IF EXISTS "Enable healthcare-related access" ON public.profiles;
  DROP POLICY IF EXISTS "Enable admin access" ON public.profiles;
EXCEPTION
  WHEN undefined_object THEN NULL;
END $$;

-- Create new simplified policies
CREATE POLICY "profiles_insert_policy"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_select_policy"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id OR
    id IN (
      SELECT provider_id FROM appointments WHERE patient_id = auth.uid()
      UNION
      SELECT patient_id FROM appointments WHERE provider_id = auth.uid()
    )
  );

CREATE POLICY "profiles_update_policy"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);