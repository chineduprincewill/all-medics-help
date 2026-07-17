-- First, drop all existing policies
DO $$ BEGIN
  DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON profiles;
  DROP POLICY IF EXISTS "Enable update for users based on user_id" ON profiles;
  DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
  DROP POLICY IF EXISTS "Users can view related healthcare profiles" ON profiles;
  DROP POLICY IF EXISTS "Enable select for users based on user_id" ON profiles;
EXCEPTION
  WHEN undefined_object THEN NULL;
END $$;

-- Create new policies with safety checks
DO $$ BEGIN
  -- Insert policy
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'profiles' 
    AND policyname = 'Enable insert for authenticated users only'
  ) THEN
    CREATE POLICY "Enable insert for authenticated users only" 
    ON profiles FOR INSERT 
    TO authenticated 
    WITH CHECK (auth.uid() = id);
  END IF;

  -- Select policy
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'profiles' 
    AND policyname = 'Enable select for users based on user_id'
  ) THEN
    CREATE POLICY "Enable select for users based on user_id" 
    ON profiles FOR SELECT 
    TO authenticated 
    USING (
      auth.uid() = id OR 
      EXISTS (
        SELECT 1 FROM appointments 
        WHERE (provider_id = profiles.id AND patient_id = auth.uid()) OR 
              (patient_id = profiles.id AND provider_id = auth.uid())
      )
    );
  END IF;

  -- Update policy
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'profiles' 
    AND policyname = 'Enable update for users based on user_id'
  ) THEN
    CREATE POLICY "Enable update for users based on user_id" 
    ON profiles FOR UPDATE 
    TO authenticated 
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);
  END IF;
END $$;

-- Modify name constraints to allow spaces
DO $$ BEGIN
  ALTER TABLE profiles
  DROP CONSTRAINT IF EXISTS first_name_check;
EXCEPTION
  WHEN undefined_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE profiles
  DROP CONSTRAINT IF EXISTS last_name_check;
EXCEPTION
  WHEN undefined_object THEN NULL;
END $$;

ALTER TABLE profiles
ADD CONSTRAINT first_name_check CHECK (first_name ~ '^[A-Za-z\-\s]+$'),
ADD CONSTRAINT last_name_check CHECK (last_name ~ '^[A-Za-z\-\s]+$');

-- Create or replace the handle_new_user function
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
    verification_status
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
    'pending'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop and recreate the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();