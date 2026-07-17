-- First, ensure the profiles table exists
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  role text NOT NULL,
  full_name text,
  first_name text,
  last_name text,
  avatar_url text,
  email_verified boolean DEFAULT false,
  account_status text DEFAULT 'active',
  last_login timestamptz,
  login_count integer DEFAULT 0,
  terms_accepted boolean DEFAULT false NOT NULL,
  terms_accepted_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  verification_status text DEFAULT 'pending'
);

-- Add constraints safely
DO $$ BEGIN
  -- Drop existing constraints if they exist
  ALTER TABLE public.profiles
    DROP CONSTRAINT IF EXISTS profiles_role_check,
    DROP CONSTRAINT IF EXISTS first_name_check,
    DROP CONSTRAINT IF EXISTS first_name_length,
    DROP CONSTRAINT IF EXISTS last_name_check,
    DROP CONSTRAINT IF EXISTS last_name_length,
    DROP CONSTRAINT IF EXISTS full_name_length,
    DROP CONSTRAINT IF EXISTS account_status_check,
    DROP CONSTRAINT IF EXISTS verification_status_check;

  -- Add constraints
  ALTER TABLE public.profiles
    ADD CONSTRAINT profiles_role_check 
      CHECK (role IN ('customer', 'healthcare', 'regulator', 'admin')),
    ADD CONSTRAINT first_name_check 
      CHECK (first_name ~ '^[A-Za-z\-\s]+$'),
    ADD CONSTRAINT first_name_length 
      CHECK (length(first_name) <= 250),
    ADD CONSTRAINT last_name_check 
      CHECK (
        role != 'customer' OR 
        (last_name IS NOT NULL AND char_length(trim(last_name)) > 1 AND last_name ~ '^[A-Za-z\-\s]+$')
      ),
    ADD CONSTRAINT last_name_length 
      CHECK (length(last_name) <= 250),
    ADD CONSTRAINT full_name_length
      CHECK (length(full_name) <= 250),
    ADD CONSTRAINT account_status_check
      CHECK (account_status IN ('active', 'suspended', 'deactivated')),
    ADD CONSTRAINT verification_status_check
      CHECK (verification_status IN ('pending', 'verified', 'rejected'));
END $$;

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Allow self insert" ON public.profiles;

-- Create policies
CREATE POLICY "Allow self insert"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = id AND
  role IN ('customer', 'healthcare', 'regulator')
);

-- Create indexes
DROP INDEX IF EXISTS idx_profiles_role;
DROP INDEX IF EXISTS idx_profiles_first_name;
DROP INDEX IF EXISTS idx_profiles_last_name;
DROP INDEX IF EXISTS idx_profiles_email_verified;
DROP INDEX IF EXISTS idx_profiles_terms_accepted;

CREATE INDEX idx_profiles_role ON public.profiles(role);
CREATE INDEX idx_profiles_first_name ON public.profiles(first_name);
CREATE INDEX idx_profiles_last_name ON public.profiles(last_name) WHERE role = 'customer';
CREATE INDEX idx_profiles_email_verified ON public.profiles(email_verified);
CREATE INDEX idx_profiles_terms_accepted ON public.profiles(terms_accepted);

-- Create handle_new_user function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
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
    RETURN NEW;
  WHEN check_violation THEN
    RAISE EXCEPTION 'Invalid profile data: %', SQLERRM;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();