-- Drop existing policies and triggers
DROP POLICY IF EXISTS "Allow self insert" ON profiles;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON profiles;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Add role validation check
ALTER TABLE profiles
DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE profiles
ADD CONSTRAINT profiles_role_check 
CHECK (role IN ('customer', 'healthcare', 'regulator', 'admin'));

-- Create new insert policy with role validation
CREATE POLICY "Allow self insert"
ON profiles
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = id AND
  role IN ('customer', 'healthcare', 'regulator')
);

-- Create function to validate and create user profile
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
DECLARE
  profile_exists boolean;
  role_value text;
  full_name_value text;
  terms_accepted_value boolean;
  terms_accepted_at_value timestamptz;
BEGIN
  -- Get values from metadata with validation
  role_value := COALESCE(new.raw_user_meta_data->>'role', 'customer');
  IF role_value NOT IN ('customer', 'healthcare', 'regulator') THEN
    RAISE EXCEPTION 'Invalid role: %', role_value;
  END IF;

  -- Get full name from metadata
  full_name_value := COALESCE(new.raw_user_meta_data->>'full_name', '');
  IF full_name_value = '' THEN
    RAISE EXCEPTION 'Full name is required';
  END IF;

  -- Get terms acceptance status
  terms_accepted_value := COALESCE((new.raw_user_meta_data->>'terms_accepted')::boolean, false);
  IF NOT terms_accepted_value THEN
    RAISE EXCEPTION 'Terms must be accepted';
  END IF;

  terms_accepted_at_value := CASE 
    WHEN terms_accepted_value THEN now()
    ELSE null
  END;

  -- Check if profile already exists
  SELECT EXISTS (
    SELECT 1 
    FROM public.profiles 
    WHERE id = new.id
  ) INTO profile_exists;

  IF profile_exists THEN
    RETURN new;
  END IF;

  -- Insert new profile with validated data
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
    )
    VALUES (
      new.id,
      role_value,
      full_name_value,
      CASE 
        WHEN role_value = 'customer' 
        THEN split_part(full_name_value, ' ', 1)
        ELSE full_name_value
      END,
      CASE 
        WHEN role_value = 'customer' 
        THEN array_to_string(array_remove(string_to_array(full_name_value, ' '), split_part(full_name_value, ' ', 1)), ' ')
        ELSE ''
      END,
      false,
      'active',
      'pending',
      terms_accepted_value,
      terms_accepted_at_value
    );
  EXCEPTION 
    WHEN unique_violation THEN
      -- Profile was created by another concurrent transaction
      NULL;
    WHEN OTHERS THEN
      RAISE EXCEPTION 'Error creating profile: %', SQLERRM;
  END;

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for new user registration
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- Create index for role-based queries
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);