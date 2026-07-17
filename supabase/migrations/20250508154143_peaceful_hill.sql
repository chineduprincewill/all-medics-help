-- Drop existing insert policy if it exists
DO $$ BEGIN
  DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON profiles;
  DROP POLICY IF EXISTS "Allow self insert" ON profiles;
EXCEPTION
  WHEN undefined_object THEN NULL;
END $$;

-- Create new self insert policy
CREATE POLICY "Allow self insert"
ON profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

-- Update handle_new_user function to check for existing profile
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  -- Check if profile already exists
  IF EXISTS (
    SELECT 1 FROM public.profiles WHERE id = new.id
  ) THEN
    RETURN new;
  END IF;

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
    COALESCE(new.raw_user_meta_data->>'role', 'customer'),
    COALESCE(new.raw_user_meta_data->>'full_name', ''),
    CASE 
      WHEN new.raw_user_meta_data->>'role' = 'customer' 
      THEN split_part(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' ', 1)
      ELSE COALESCE(new.raw_user_meta_data->>'full_name', '')
    END,
    CASE 
      WHEN new.raw_user_meta_data->>'role' = 'customer' 
      THEN array_to_string(array_remove(string_to_array(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' '), split_part(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' ', 1)), ' ')
      ELSE ''
    END,
    false,
    'active',
    'pending',
    COALESCE((new.raw_user_meta_data->>'terms_accepted')::boolean, false),
    CASE 
      WHEN (new.raw_user_meta_data->>'terms_accepted')::boolean = true 
      THEN COALESCE(
        (new.raw_user_meta_data->>'terms_accepted_at')::timestamptz,
        now()
      )
      ELSE null
    END
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;